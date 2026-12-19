using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using Petty.App.Resources;
using Petty.Core.Diagnostics;
using Petty.Core.Domain;

namespace Petty.App.Views;

/// <summary>
/// Rename and recreate. Breed and coat are fixed after creation and are only shown.
/// The window never shuts the application down; closing it leaves the pet running.
/// </summary>
public partial class SettingsWindow : Window
{
    private static readonly Brush ErrorBrush = new SolidColorBrush(Color.FromRgb(0x64, 0x23, 0x37));
    private static readonly Brush OkBrush = new SolidColorBrush(Color.FromRgb(0x2E, 0x6B, 0x2E));

    private readonly Localization _localization;
    private readonly IAppLog _log;
    private readonly string _breed;
    private readonly string _species;
    private string _savedName;
    private bool _ready;
    private PetBond _bond;

    internal SettingsWindow(string petName, string species, string breed, Localization localization, IAppLog log)
    {
        _localization = localization;
        _log = log;
        _breed = breed;
        _species = species;
        _savedName = petName;
        InitializeComponent();
        AdaptiveWindowLayout.Attach(this);
        NameBox.Text = petName;
        LanguageSelector.SelectedIndex = localization.Preferences.Language switch
        {
            "ru" => 1,
            "en" => 2,
            _ => 0
        };
        AutostartCheck.IsChecked = localization.Preferences.Autostart;
        UpdateAppearance();
        _ready = true;
        PetTitle.Text = petName;
        Loaded += (_, _) => NameBox.SelectAll();
    }

    public event Func<string, bool>? RenameRequested;

    public event EventHandler? NewPetRequested;

    public event EventHandler? TutorialRequested;

    internal void UpdateBond(PetBond bond)
    {
        _bond = bond;
        Points.Text = $"{bond.Points}/{PetBond.Close}";
        bool wasEditable = !NameBox.IsReadOnly;
        NameBox.IsReadOnly = bond.Points < PetBond.Close;
        SaveNameButton.IsEnabled = !NameBox.IsReadOnly;
        if (NameBox.IsReadOnly && wasEditable)
        {
            NameBox.Text = _savedName;
            StatusText.Text = string.Empty;
        }

    }

    private void OnBond(object sender, RoutedEventArgs e)
    {
        (bool Unlocked, string Label) Level(int threshold, string key) => (_bond.Points >= threshold, $"{threshold} — {Text(key)}");
        (bool Unlocked, string Label)[] levels = new[] { Level(PetBond.Familiar, "PocketInvite"), Level(PetBond.Greeting, "PocketGreet"), Level(PetBond.Close, "PocketRename") };
        StatusText.DataContext = levels;
        ShowStatus(string.Join(Environment.NewLine, levels.Select(level => $"{(level.Unlocked ? "✓" : "✕")}  {level.Label}")),
            (Brush)FindResource("PocketText"), NoticeKind.Bond);
    }

    private void OnNameFocus(object sender, RoutedEventArgs e)
    {
        if (NameBox.IsReadOnly)
        {
            ShowStatus(Text("RenameLocked"), ErrorBrush, NoticeKind.Warning);
        }
    }


    private void OnTutorial(object sender, RoutedEventArgs e) => TutorialRequested?.Invoke(this, EventArgs.Empty);

    private void OnNameChanged(object sender, TextChangedEventArgs e)
    {
        if (!_ready || NameBox.IsReadOnly)
        {
            return;
        }

        StatusText.Text = string.Empty;
    }

    internal void SetPortrait(ImageSource? image) => Portrait.Source = image;


    private void OnTab(object sender, RoutedEventArgs e)
    {
        if (!_ready)
        {
            return;
        }
        PetPanel.Visibility = PetTab.IsChecked == true ? Visibility.Visible : Visibility.Hidden;
        AppPanel.Visibility = AppTab.IsChecked == true ? Visibility.Visible : Visibility.Hidden;
    }

    private void OnSaveName(object sender, RoutedEventArgs e) => SaveName();

    private bool SaveName()
    {
        if (NameBox.IsReadOnly)
        {
            return true;
        }

        if (!PetNameRules.TryNormalize(NameBox.Text, out string? name, out _))
        {
            ShowStatus(Text("NameInvalid"), ErrorBrush);
            return false;
        }

        if (name == _savedName)
        {
            return true;
        }

        if (RenameRequested?.Invoke(name) != true)
        {
            ShowSaveError();
            return false;
        }
        _savedName = name;
        PetTitle.Text = NameBox.Text = name;
        ShowStatus(Text("NameSaved"), OkBrush, NoticeKind.Success);
        return true;
    }

    internal void ShowReplacementError() => ShowStatus(Text("ReplacementError"), ErrorBrush);

    private void OnNewPet(object sender, RoutedEventArgs e)
    {
        var confirmation = new ConfirmNewPetWindow { Owner = this, PetName = { Text = _savedName } };
        if (confirmation.ShowDialog() == true)
        {
            NewPetRequested?.Invoke(this, EventArgs.Empty);
        }
    }

    private string? DraftLanguage => LanguageSelector.SelectedIndex switch { 1 => "ru", 2 => "en", _ => null };

    private void OnDraftChanged(object sender, RoutedEventArgs e)
    {
        if (!_ready)
        {
            return;
        }
        ProgramStatusText.Text = string.Empty;
        SaveAppButton.IsEnabled = DraftLanguage != _localization.Preferences.Language ||
            AutostartCheck.IsChecked != _localization.Preferences.Autostart;
    }

    private void OnSaveApp(object sender, RoutedEventArgs e)
    {
        ProgramStatusText.Text = string.Empty;
        try
        {
            _localization.SaveSettings(DraftLanguage, AutostartCheck.IsChecked == true);
            SaveAppButton.IsEnabled = false;
            UpdateAppearance();
            UpdateBond(_bond);
            StatusText.Text = string.Empty;
            if (ProgramStatusText.Text.Length == 0)
            {
                ProgramStatusText.Tag = NoticeKind.Success;
                ProgramStatusText.Foreground = OkBrush;
                ProgramStatusText.Text = Text("PocketSaved");
            }
        }
        catch (Exception ex) when (ex is System.IO.IOException or UnauthorizedAccessException or NotSupportedException)
        {
            _log.Error("Could not save preferences.", ex);
            ProgramStatusText.Tag = NoticeKind.Error;
            ProgramStatusText.Foreground = ErrorBrush;
            ProgramStatusText.Text = Text("PreferencesError");
        }
    }

    private string Text(string key) => (string)FindResource(key);

    private void OnLicenses(object sender, RoutedEventArgs e) => CreateLicensesWindow().ShowDialog();

    internal Window CreateLicensesWindow()
    {
        var window = new Window
        {
            Title = Text("Licenses"),
            Tag = "Licenses",
            Style = (Style)FindResource("PocketWindow"),
            Owner = IsLoaded ? this : null,
            Width = 580,
            Height = 500,
            ResizeMode = ResizeMode.NoResize,
            WindowStartupLocation = WindowStartupLocation.CenterScreen,
            Content = new TextBox
            {
                Text = Sprites.EmbeddedContent.Licenses,
                FontFamily = new FontFamily("Segoe UI"),
                Padding = new Thickness(12),
                Background = (Brush)FindResource("PocketDisplay"),
                BorderThickness = new Thickness(5),
                BorderBrush = (Brush)FindResource("PocketBorder"),
                IsReadOnly = true,
                TextWrapping = TextWrapping.Wrap,
                VerticalScrollBarVisibility = ScrollBarVisibility.Hidden,
                Margin = new Thickness(16)
            }
        };
        AdaptiveWindowLayout.Attach(window);
        window.PreviewKeyDown += (_, args) =>
        {
            if (args.Key == System.Windows.Input.Key.Escape)
            {
                window.Close();
            }
        };
        return window;
    }

    internal void ShowAutostartError()
    {
        ProgramStatusText.Tag = NoticeKind.Error;
        ProgramStatusText.Foreground = ErrorBrush;
        AppTab.IsChecked = true;
        ProgramStatusText.Text = Text("AutostartError");
    }
    internal void ShowSaveError() => ShowStatus(Text("PetSaveError"), ErrorBrush);

    private void UpdateAppearance() => AppearanceText.Text = Localization.SpeciesName(_species) + Environment.NewLine + Localization.BreedName(_breed);

    private void ShowStatus(string text, Brush brush, NoticeKind kind = NoticeKind.Error)
    {
        StatusText.Tag = kind;
        StatusText.Foreground = brush;
        StatusText.Text = string.Empty;
        StatusText.Text = text;
    }
}
