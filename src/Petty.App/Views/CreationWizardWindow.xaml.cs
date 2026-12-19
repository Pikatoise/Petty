using System.Windows;
using System.Windows.Controls;
using System.Windows.Threading;
using Petty.App.Sprites;
using Petty.Core.Animation;
using Petty.Core.Domain;

namespace Petty.App.Views;

/// <summary>Collects the name and appearance; application composition creates the pet.</summary>
public partial class CreationWizardWindow : Window
{
    private readonly string[] _species;
    private BreedOption[] _options = [];
    private int _speciesIndex;
    private int _breedIndex;
    private readonly BreedOption[] _breeds;
    private sealed record BreedOption(SpriteVariant Variant, string Label);
    private readonly IReadOnlyList<SpriteVariant> _variants;
    private SpriteVariant[] _coats = [];
    private int _coatIndex;
    private SpriteClip? _idle;
    private readonly AnimationPlayback _playback = new();
    private readonly DispatcherTimer _previewTimer = new();

    public CreationWizardWindow(IReadOnlyList<SpriteVariant> variants, bool firstRun, string initialName, string? warning,
        SpriteSheet? initialSheet = null)
    {
        _variants = variants;
        InitializeComponent();
        AdaptiveWindowLayout.Attach(this);

        if (!firstRun)
        {
            SetResourceReference(TitleProperty, "NewPetTitle");
            CancelButton.SetResourceReference(ContentControl.ContentProperty, "Cancel");
        }
        NameBox.Text = initialName;
        if (warning is { } text)
        {
            WarningText.Tag = Petty.App.Resources.NoticeKind.Warning;
            WarningText.Text = text;
        }
        _previewTimer.Tick += OnPreviewTick;
        SelectedSheet = initialSheet;
        _breeds = variants.GroupBy(v => (v.SpeciesId.ToLowerInvariant(), v.BreedId.ToLowerInvariant()))
            .Select(group => group.FirstOrDefault(v => v.AssetId == initialSheet?.Metadata.Character)
                ?? group.FirstOrDefault(v => v.IsDefault)
                ?? group.FirstOrDefault(v => v.AssetId == PetCatalog.DefaultAssetId)
                ?? group.OrderBy(v => v.AssetId, StringComparer.OrdinalIgnoreCase).First())
            .Select(v => new BreedOption(v, Localization.BreedName(v.BreedId))).ToArray();
        _species = _breeds.Select(v => v.Variant.SpeciesId).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        if (_species.Length > 0)
        {
            string species = _breeds.FirstOrDefault(v => v.Variant.AssetId == initialSheet?.Metadata.Character)?.Variant.SpeciesId ?? "cat";
            _speciesIndex = Math.Max(0, Array.IndexOf(_species, species));
            SelectSpecies(initialSheet?.Metadata.Character);
            (initialSheet is null ? SpeciesSlot : CoatSlot).IsChecked = true;
        }
        else
        {
            Slots.IsEnabled = NameBox.IsEnabled = PreviousCoatButton.IsEnabled = NextCoatButton.IsEnabled = false;
            LiveName.Text = "—";
            ErrorText.Text = Localization.Text("NoSprites");
            CreateButton.IsEnabled = false;
        }
        Loaded += (_, _) => NameBox.SelectAll();
        Closed += (_, _) => _previewTimer.Stop();
    }

    internal Func<string, SpriteVariant, bool>? SaveRequested
    {
        get; set;
    }
    public string ConfirmedName { get; private set; } = string.Empty;

    public SpriteVariant? SelectedVariant => _coats.Length == 0 ? null : _coats[_coatIndex];
    public SpriteSheet? SelectedSheet
    {
        get; private set;
    }

    private void OnNameEdited(object sender, TextChangedEventArgs e)
    {
        LiveName.Text = string.IsNullOrWhiteSpace(NameBox.Text) ? "—" : NameBox.Text.Trim();
        if (SelectedSheet is not null)
        {
            ErrorText.Text = string.Empty;
        }
    }

    private void SelectSpecies(string? preferred = null)
    {
        _options = _breeds.Where(v => v.Variant.SpeciesId.Equals(_species[_speciesIndex], StringComparison.OrdinalIgnoreCase)).ToArray();
        _breedIndex = Math.Max(0, Array.FindIndex(_options, b => b.Variant.AssetId == (preferred ?? PetCatalog.DefaultAssetId)));
        SelectBreed();
    }

    private void SelectBreed()
    {
        BreedOption breed = _options[_breedIndex];
        _coats = _variants.Where(v => v.SpeciesId.Equals(breed.Variant.SpeciesId, StringComparison.OrdinalIgnoreCase)
                && v.BreedId.Equals(breed.Variant.BreedId, StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(v => v.IsDefault).ThenBy(v => v.AssetId, StringComparer.OrdinalIgnoreCase).ToArray();
        _coatIndex = Math.Max(0, Array.FindIndex(_coats, v => v.AssetId == breed.Variant.AssetId));
        LoadSelectedCoat();
    }

    private void OnSlot(object sender, RoutedEventArgs e) => UpdateSelection();

    private void UpdateSelection()
    {
        string species = Localization.SpeciesName(_species[_speciesIndex]);
        string breed = _options[_breedIndex].Label;
        Description.Text = $"{species} · {breed}";
        (string label, int count) = SpeciesSlot.IsChecked == true ? (species, _species.Length) :
            BreedSlot.IsChecked == true ? (breed, _options.Length) :
            (string.Format(Localization.Text("CoatPositionFormat"), _coatIndex + 1, _coats.Length), _coats.Length);
        CurrentValue.Text = label;
        PreviousCoatButton.IsEnabled = NextCoatButton.IsEnabled = count > 1;
    }

    private void OnPreviousCoat(object sender, RoutedEventArgs e) => Step(-1);
    private void OnNextCoat(object sender, RoutedEventArgs e) => Step(1);

    private void Step(int direction)
    {
        if (SpeciesSlot.IsChecked == true)
        {
            _speciesIndex = (_speciesIndex + direction + _species.Length) % _species.Length;
            SelectSpecies();
        }
        else if (BreedSlot.IsChecked == true)
        {
            _breedIndex = (_breedIndex + direction + _options.Length) % _options.Length;
            SelectBreed();
        }
        else if (_coats.Length > 1)
        {
            _coatIndex = (_coatIndex + direction + _coats.Length) % _coats.Length;
            LoadSelectedCoat();
        }
    }

    private void LoadSelectedCoat()
    {
        UpdateSelection();
        if (SelectedVariant is not { } variant)
        {
            return;
        }

        try
        {
            if (SelectedSheet?.Metadata.Character != variant.AssetId)
            {
                SelectedSheet = SpriteSheetLoader.Load(variant.Directory, variant.AssetId);
            }

            _idle = SelectedSheet.GetClip(PetAnimationMap.Idle);
            _playback.Play(_idle.Metadata, restart: true);
            _previewTimer.Interval = TimeSpan.FromSeconds(1 / Math.Clamp(_idle.FramesPerSecond, 1, 60));
            _previewTimer.Start();
            ShowPreviewFrame();
            ErrorText.Text = string.Empty;
            CreateButton.IsEnabled = true;
        }
        catch (Exception ex) when (ex is System.IO.IOException or System.IO.InvalidDataException or UnauthorizedAccessException or System.Text.Json.JsonException or ArgumentException or NotSupportedException)
        {
            SelectedSheet = null;
            _idle = null;
            _previewTimer.Stop();
            PreviewImage.Source = null;
            if (Application.Current is App app)
            {
                app.LogError("Could not load sprite appearance.", ex);
            }

            ErrorText.Text = Localization.Text("AppearanceLoadError");
            CreateButton.IsEnabled = false;
        }
    }

    private void OnPreviewTick(object? sender, EventArgs e)
    {
        _playback.Advance(_previewTimer.Interval);
        ShowPreviewFrame();
    }

    private void ShowPreviewFrame()
    {
        if (_idle is not null)
        {
            PreviewImage.Source = _idle[_playback.FrameIndex].Image;
        }
    }

    private void OnCreate(object sender, RoutedEventArgs e)
    {
        if (!PetNameRules.TryNormalize(NameBox.Text, out string? name, out _))
        {
            ErrorText.Text = Localization.Text("NameInvalid");
            NameBox.Focus();
            return;
        }
        if (SelectedSheet is null || SelectedVariant is null)
        {
            return;
        }

        if (SaveRequested?.Invoke(name, SelectedVariant) == false)
        {
            ErrorText.Text = Localization.Text("PetSaveError");
            return;
        }
        ConfirmedName = name;
        DialogResult = true;
    }

    private void OnCancel(object sender, RoutedEventArgs e) => DialogResult = false;
}
