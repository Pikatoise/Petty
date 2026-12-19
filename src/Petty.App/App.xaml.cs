using System.IO;
using System.Text.Json;
using System.Windows;
using System.Windows.Threading;
using Petty.App.Delivery;
using Petty.App.Desktop;
using Petty.App.Online;
using Petty.App.Pet;
using Petty.App.Sprites;
using Petty.App.Tray;
using Petty.App.Views;
using Petty.App.Views.Online;
using Petty.Core.Diagnostics;
using Petty.Core.Domain;
using Petty.Core.Persistence;
using Petty.Core.Preferences;
using Petty.Core.Runtime;
using Petty.Online.Client;

namespace Petty.App;

/// <summary>
/// Composes pet creation, live sessions, settings, tray integration and shutdown.
/// </summary>
public partial class App : Application
{
    private sealed class StartupMessageException(string message) : Exception(message)
    {
    }
    private static readonly JsonSerializerOptions ReportJsonOptions = new() { WriteIndented = true };

    private readonly DisplayService _displayService = new();

    private AppOptions _options = new();
    private PetPaths? _paths;
    private string? _assetDirectory;
    private IReadOnlyList<SpriteVariant> _variants = Array.Empty<SpriteVariant>();
    private IReadOnlyList<DisplayInfo> _displayLayout = Array.Empty<DisplayInfo>();
    private FileAppLog? _log;
    private PetStateStore? _store;
    private PetTuning? _tuning;
    private PetRuntime? _runtime;
    private SpriteSheet? _sheet;
    private PetWindow? _window;
    private PropWindow? _bowlWindow;
    private PropWindow? _ballWindow;
    private PropWindow? _handWindow;
    private PropImage? _bowlEmptyImage;
    private PetSession? _session;
    private TrayService? _tray;
    private SettingsWindow? _settings;
    private DispatcherTimer? _exitTimer;
    private DispatcherTimer? _autoSaveTimer;
    private System.Threading.Mutex? _singleInstance;
    private bool _stateWasPersisted;
    private bool _shutdownStarted;
    private Localization? _localization;
    private ShellRestartWatcher? _shellWatcher;
    private OnlineWindows? _onlineWindows;
    private PostmanCoordinator? _postman;
    internal OnlineCoordinator? Online
    {
        get; private set;
    }
#if DEBUG
    private DebugTuningStore? _debugStore;
    private DebugTuning _debugTuning = new();
    private DebugWindow? _debugWindow;
    private bool _debugLoadError;
#endif

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        ShutdownMode = ShutdownMode.OnExplicitShutdown;

        DispatcherUnhandledException += OnDispatcherUnhandledException;
        AppDomain.CurrentDomain.UnhandledException += OnDomainUnhandledException;

        try
        {
            _options = AppOptions.Parse(e.Args);
            _paths = PetPaths.Resolve(_options.DataDirectory);
            _log = new FileAppLog(_paths.LogFile);
            var preferences = new PreferencesStore(Path.Combine(_paths.DataDirectory, "preferences.json"));
            _localization = new Localization(preferences, preferences.Load(message => _log.Warn(message)));
            _localization.AutostartChanged += (_, _) => SynchronizeAutostart();
        }
        catch (Exception ex)
        {
            _log?.Error("Startup initialization failed.", ex);
            string initialMessage = System.Globalization.CultureInfo.InstalledUICulture.TwoLetterISOLanguageName == "ru"
                ? "Не удалось запустить Petty. Проверьте параметры запуска и доступ к папке данных."
                : "Petty could not start. Check its launch arguments and access to the data folder.";
            PocketDialog.ShowMessage(
                initialMessage + Environment.NewLine + Environment.NewLine + ex.Message,
                "Petty");
            Shutdown(2);
            return;
        }

        _log.Info($"Petty starting (pid {Environment.ProcessId}). Data directory: {_paths.DataDirectory}");

        // Two instances would fight over the same state file and tray icon.
        _singleInstance = new System.Threading.Mutex(initiallyOwned: true, @"Local\Petty.SingleInstance", out bool isFirst);
        if (!isFirst)
        {
            _log.Warn("Another Petty instance is already running; this one exits.");
            Shutdown(3);
            return;
        }

        try
        {
            StartPet();
        }
        catch (Exception ex)
        {
            _log.Error("Startup failed.", ex);
            PocketDialog.ShowMessage(
                (ex is StartupMessageException ? ex.Message : Localization.Text("StartError")) + Environment.NewLine + Environment.NewLine +
                Localization.Text("LogPath") + Environment.NewLine + _log.FilePath,
                "Petty");
            Shutdown(1);
        }
    }

    protected override void OnExit(ExitEventArgs e)
    {
        _postman?.Dispose();
        _postman = null;
        _onlineWindows?.Dispose();
        _onlineWindows = null;
        // The coordinator never awaits the Dispatcher; all network awaits run off the UI thread.
        try
        {
            Online?.DisposeAsync().AsTask().GetAwaiter().GetResult();
        }
        catch (Exception) { _log?.Warn("Online shutdown did not complete."); }
        Online = null;
        _shellWatcher?.Dispose();
        _shellWatcher = null;
        StopAppTimers();
        CloseSecondaryWindows();
        StopSession();
        _window = null;
        _sheet = null;
        _runtime = null;
        _bowlWindow = null;
        _ballWindow = null;
        _handWindow = null;
        _bowlEmptyImage = null;
        _tray?.Dispose();
        _tray = null;
        _singleInstance?.Dispose();
        _singleInstance = null;
        _log?.Info("Petty stopped.");
        base.OnExit(e);
    }

    protected override void OnSessionEnding(SessionEndingCancelEventArgs e)
    {
        _log?.Info($"Windows session ending ({e.ReasonSessionEnding}); saving without departure animation.");
        _shutdownStarted = true;
        _postman?.SetHomeReady(false);
        StopAppTimers();
        SaveState("session-ending");
        // WPF calls Shutdown after this non-cancelled event; OnExit disposes resources.
        base.OnSessionEnding(e);
        e.Cancel = false;
    }

    private void StartPet()
    {
        DateTimeOffset now = DateTimeOffset.UtcNow;
        PetTuning tuning = PetTuning.Default.Sanitized();
#if DEBUG
        _debugStore = new DebugTuningStore(Path.Combine(_paths!.DataDirectory, "dev-tuning.json"));
        try
        {
            _debugTuning = _debugStore.Load();
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException or NotSupportedException)
        {
            _log!.Error("Could not load debug tuning; defaults are in use.", ex);
            _debugTuning = new DebugTuning();
            _debugLoadError = true;
        }
        tuning = _debugTuning.ToPetTuning();
#endif
        _tuning = tuning;

        _store = new PetStateStore(_paths!.StateFile, tuning);
        LoadResult load = _store.Load();
        _log!.Info($"State: {load.Status}. {load.Message}".TrimEnd());

        if (load.Status is LoadStatus.UnsupportedVersion)
        {
            throw new StartupMessageException(Localization.Text("StateUnsupported"));
        }

        string assetDirectory = SpriteAssetLocator.FindSharedDirectory()
            ?? throw new StartupMessageException(Localization.Text("AssetsMissing"));

        _assetDirectory = assetDirectory;
        _variants = SpriteAssetLocator.Discover(Path.Combine(_paths.DataDirectory, "sprites"), message => _log.Warn(message));

        _displayLayout = _displayService.GetDisplays();

        PetRuntime runtime;
        bool bondUpdatedOnLoad = false;

        if (load.Snapshot is not null)
        {
            try
            {
                string savedAsset = load.Snapshot.AssetId == PetCatalog.LegacyAssetId ? PetCatalog.DefaultAssetId : load.Snapshot.AssetId;
                SpriteVariant variant = _variants.FirstOrDefault(v => v.AssetId == savedAsset)
                    ?? throw new InvalidDataException($"Saved sprite '{load.Snapshot.AssetId}' was not found.");
                _sheet = SpriteSheetLoader.Load(variant.Directory, variant.AssetId);
                if (PetCatalog.MigrateLegacyAppearance(load.Snapshot))
                {
                    _log.Info($"Migrated retired appearance '{PetCatalog.LegacyAssetId}' to '{PetCatalog.DefaultAssetId}'; pet identity and needs preserved.");
                }

                _stateWasPersisted = true;
                runtime = PetRuntime.Restore(load.Snapshot, tuning, now);
                bondUpdatedOnLoad = runtime.Snapshot.Bond != load.Snapshot.Bond;
                _log.Info($"Restored '{runtime.Snapshot.PetName}' (satiety {runtime.Needs.Satiety:F0}, happiness {runtime.Needs.Happiness:F0}).");
            }
            catch (Exception ex) when (ex is IOException or InvalidDataException or UnauthorizedAccessException or System.Text.Json.JsonException or ArgumentException or NotSupportedException)
            {
                _log.Error("The saved appearance is missing or invalid.", ex);
                MessageBoxResult choice = PocketDialog.ShowMessage(string.Format(Localization.Text("SavedAppearanceRecovery"), load.Snapshot.AssetId),
                    "Petty", confirm: true);
                if (choice != MessageBoxResult.Yes)
                {
                    Shutdown();
                    return;
                }
                var wizard = new CreationWizardWindow(_variants, firstRun: false, PetNameRules.DefaultName, null);
                if (RunCreator(wizard, tuning) is not { } created)
                {
                    Shutdown();
                    return;
                }
                _sheet = wizard.SelectedSheet!;
                runtime = created;
            }
        }
        else if (_options.CreateName is { } createName)
        {
            SpriteVariant variant = _variants.FirstOrDefault(v => v.AssetId == PetCatalog.DefaultAssetId)
                ?? _variants.FirstOrDefault() ?? throw new StartupMessageException(Localization.Text("NoSprites"));
            _sheet = SpriteSheetLoader.Load(variant.Directory, variant.AssetId);
            runtime = CreatePet(createName, tuning, variant);
            _log.Info($"Created '{runtime.Snapshot.PetName}' from --create-name.");
        }
        else
        {
            if (load.Status == LoadStatus.Missing && !_localization!.Preferences.TutorialCompleted)
            {
                var tutorial = new TutorialWindow(_variants, assetDirectory, firstRun: true);
                tutorial.CompletionRequested += () =>
                {
                    try
                    {
                        _localization.CompleteTutorial();
                        return true;
                    }
                    catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or NotSupportedException)
                    {
                        _log.Error("Could not save tutorial completion.", ex);
                        return false;
                    }
                };
                if (tutorial.ShowDialog() != true)
                {
                    _log.Info("First-run tutorial was closed; exiting before pet creation.");
                    Shutdown();
                    return;
                }
            }

            string? warning = load.Status is LoadStatus.Corrupt or LoadStatus.UnsupportedVersion
                ? Localization.Text("CorruptState")
                : null;

            var wizard = new CreationWizardWindow(_variants, firstRun: true, PetNameRules.DefaultName, warning);
            if (RunCreator(wizard, tuning) is not { } created)
            {
                _log.Info("Pet creation was cancelled; exiting.");
                Shutdown();
                return;
            }

            _sheet = wizard.SelectedSheet!;
            runtime = created;
        }

        _log.Info($"Loaded '{_sheet.Metadata.Character}': {_sheet.Clips.Count} clips, " +
                  $"{_sheet.FrameWidth}x{_sheet.FrameHeight} frames, ground row {_sheet.GroundRow}.");

        StartSession(runtime, tuning);
        if (bondUpdatedOnLoad)
        {
            SaveState("bond-on-load");
        }

        SynchronizeAutostart();

        // WPF finishes applying the window styles after the first frame, so the style
        // audit waits until the dispatcher is idle instead of reporting a false alarm.
        Dispatcher.BeginInvoke(
            DispatcherPriority.ApplicationIdle,
            () => { if (_window is not null) { DesktopWindowService.VerifyPetWindowStyles(_window.Handle, _log!); } });

        WriteReport(_paths.StartupReportFile, "startup");

        if (_options.ExitAfter is { } delay)
        {
            _log.Info($"Automatic exit scheduled in {delay.TotalSeconds:F1}s (diagnostic switch).");
            _exitTimer = new DispatcherTimer { Interval = delay };
            _exitTimer.Tick += OnExitTimerTick;
            _exitTimer.Start();
        }
    }

    /// <summary>Creates and immediately persists a pet, so autosave has a file to update.</summary>
    private PetRuntime CreatePet(string name, PetTuning tuning, SpriteVariant variant)
    {
        var runtime = PetRuntime.CreateNew(name, tuning, DateTimeOffset.UtcNow);
        runtime.Snapshot.AssetId = variant.AssetId;
        runtime.Snapshot.BreedId = variant.BreedId;
        runtime.Snapshot.CoatId = variant.CoatId;
        _store!.Save(runtime.ToSnapshot());
        _stateWasPersisted = true;
        _log?.Info($"New pet '{runtime.Snapshot.PetName}' saved.");

        return runtime;
    }

    /// <summary>Shows the pet window (once) and runs a session for <paramref name="runtime"/>.</summary>
    private void StartSession(PetRuntime runtime, PetTuning tuning)
    {
        _runtime = runtime;

        if (_window is null)
        {
            _window = new PetWindow(_sheet!, _log!);
            _window.Show();
            _window.AttachToDesktop(_options.DesktopLayer, _log!);
        }

        if (_bowlWindow is null)
        {
            CreatePropWindows();
        }

        StopSession();
        _session = new PetSession(
            runtime, _sheet!, _window, _bowlWindow!, _ballWindow!, _handWindow!, _displayService, _assetDirectory!, tuning, _log!);
#if DEBUG
        _session.ApplyDebugTuning(tuning, _debugTuning.TimeScale);
#endif
        _session.ExitAnimationCompleted += OnExitAnimationCompleted;
        _session.StateChanged += OnSessionStateChanged;
        _session.LetterRequested += OnLetterRequested;
        _session.EnteringCompleted += OnHomeEntered;
        _session.SetLetterAvailable(Online?.Account is not null && Online.Client.SessionId is not null);
        _session.Start();

        if (_autoSaveTimer is null)
        {
            _autoSaveTimer = new DispatcherTimer { Interval = tuning.AutoSaveInterval };
            _autoSaveTimer.Tick += OnAutoSaveTick;
            _autoSaveTimer.Start();
        }

        if (_tray is null)
        {
            CreateTray();
        }

        _shellWatcher ??= new ShellRestartWatcher(RestoreShell,
            () => _options.DesktopLayer == DesktopLayerMode.AboveDesktop ? _window?.Handle ?? IntPtr.Zero : IntPtr.Zero);
        try
        {
            Online ??= OnlineCoordinator.FromEnvironment(_paths!.DataDirectory,
                action => Dispatcher.BeginInvoke(action), () => _log?.Warn("Online service unavailable; local pet remains active."));
            if (Online is not null)
            {
                _onlineWindows ??= new OnlineWindows(Online, available => _session?.SetLetterAvailable(available));
                _postman ??= new PostmanCoordinator(Online, _displayService, _options.DesktopLayer, _log!, () =>
                {
                    if (_bowlWindow is null)
                    {
                        return [];
                    }
                    (int Left, int Top, int Width, int Height) rect = _bowlWindow.ScreenRect;
                    return [new ScreenRect(rect.Left, rect.Top, rect.Width, rect.Height)];
                });
                _postman.SetHomeReady(_session.HasEntered);
            }
            Online?.UpdatePet(new PetProfile(runtime.Snapshot.PetName, runtime.Snapshot.AssetId));
            _ = Online?.StartAsync();
        }
        catch (Exception)
        {
            _log?.Warn("Online configuration unavailable; local pet remains active.");
        }
    }

    private void SynchronizeAutostart()
    {
        // Diagnostic runs must not register temporary builds or change the owner's startup entry.
        if (!string.IsNullOrWhiteSpace(_options.DataDirectory) ||
            !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable(PetPaths.DataDirectoryVariable)))
        {
            _log?.Info("Autostart integration skipped for an isolated data directory.");
            return;
        }
        try
        {
            AutostartService.Apply(_localization!.Preferences.Autostart);
            _log?.Info($"Autostart synchronized (enabled={_localization.Preferences.Autostart}).");
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.Security.SecurityException or ArgumentException or NotSupportedException)
        {
            _log?.Error("Could not synchronize Windows autostart. Move Petty to an accessible folder and retry the setting.", ex);
            ShowSettings();
            _settings?.ShowAutostartError();
        }
    }

    private void RestoreShell()
    {
        if (_shutdownStarted || _window is null)
        {
            return;
        }

        _tray?.ClosePopup();
        _window.AttachToDesktop(_options.DesktopLayer, _log!);
        foreach (PropWindow prop in Windows.OfType<PropWindow>())
        {
            prop.AttachToDesktop(_options.DesktopLayer, _log!);
        }

        _session?.RestoreShell();
        _postman?.RestoreShell();
        _log?.Info("Shell recovery: desktop windows reattached; tray icon restoration is handled by NotifyIcon.");
    }

    /// <summary>
    /// Bowl and ball live in their own layered windows, created with the first pet.
    /// The bowl is interactive (click = food, drag = move); the ball never takes input.
    /// </summary>
    private void CreatePropWindows()
    {
        _bowlEmptyImage = PropImage.Load(Path.Combine(_assetDirectory!, "bowl-empty.png"));
        var ballImage = PropImage.Load(Path.Combine(_assetDirectory!, "ball.png"));

        _bowlWindow = new PropWindow(_bowlEmptyImage, interactive: true, _log!);
        _bowlWindow.Show();
        _bowlWindow.AttachToDesktop(_options.DesktopLayer, _log!);

        _ballWindow = new PropWindow(ballImage, interactive: false, _log!);
        _ballWindow.Show();
        _ballWindow.AttachToDesktop(_options.DesktopLayer, _log!);
        _ballWindow.Hide();
        _handWindow = new PropWindow(PropImage.Load(Path.Combine(_assetDirectory!, "hand.png")), interactive: false, _log!);
        _handWindow.Show();
        _handWindow.AttachToDesktop(_options.DesktopLayer, _log!);
        _handWindow.Hide();

        _log!.Info(
            $"Prop windows ready (bowl {_bowlWindow.PhysicalWidth}x{_bowlWindow.PhysicalHeight}, " +
            $"ball {_ballWindow.PhysicalWidth}x{_ballWindow.PhysicalHeight}).");
    }

    private void CreateTray()
    {
        string iconPath = Path.Combine(_assetDirectory!, TrayService.TrayIconFileName);
        _tray = new TrayService(iconPath, _log!, () => _runtime?.Needs ?? default);
        _tray.SettingsRequested += (_, _) => ShowSettings();
        _tray.AccountRequested += (_, _) => ShowOnlineAccount();
        _tray.ExitRequested += (_, _) => RequestExitFromTray();
#if DEBUG
        _tray.DebugRequested += (_, _) => ShowDebugWindow();
#endif
    }

#if DEBUG
    private void ShowDebugWindow()
    {
        if (_runtime is null || _debugStore is null)
        {
            return;
        }

        if (_debugWindow is { IsVisible: true })
        {
            _debugWindow.Activate();
            return;
        }
        _debugWindow = new DebugWindow(_runtime, () => _session, _debugTuning, _debugStore,
            settings => { _debugTuning = settings; _tuning = settings.ToPetTuning(); _session?.ApplyDebugTuning(_tuning, settings.TimeScale); },
            () => SaveState("debug"));
        if (_debugLoadError)
        {
            _debugWindow.ShowLoadError();
        }

        _debugWindow.Closed += (_, _) => _debugWindow = null;
        _debugWindow.Show();
    }
#endif

    internal void LogError(string message, Exception exception) => _log?.Error(message, exception);

    private void ShowSettings()
    {
        if (_runtime is null)
        {
            return;
        }

        if (_settings is { IsVisible: true })
        {
            _settings.Activate();
            return;
        }

        _settings = new SettingsWindow(_runtime.Snapshot.PetName, _variants.FirstOrDefault(v => v.AssetId == _runtime.Snapshot.AssetId)?.SpeciesId ?? "cat", _runtime.Snapshot.BreedId, _localization!, _log!);
        _settings.SetPortrait(_sheet?.GetClip(Petty.Core.Animation.PetAnimationMap.Idle)[0].Image);
        _settings.UpdateBond(_runtime.Snapshot.Bond);
        _settings.RenameRequested += OnRenameRequested;
        _settings.NewPetRequested += OnNewPetRequested;
        _settings.TutorialRequested += (_, _) =>
        {
            var tutorial = new TutorialWindow(_variants, _assetDirectory!, firstRun: false)
            {
                Owner = _settings
            };
            tutorial.ShowDialog();
        };
        _settings.Closed += (_, _) => _settings = null;
        _settings.Show();
        _settings.Activate();
    }

    private void ShowOnlineAccount()
    {
        if (_onlineWindows is not null)
        {
            _onlineWindows.ShowAccount();
        }
        else
        {
            var account = new AccountWindow { Owner = _settings };
            account.ShowDialog();
        }
    }

    private bool OnRenameRequested(string name)
    {
        if (_runtime is null || _runtime.Snapshot.Bond.Points < PetBond.Close)
        {
            return false;
        }

        string previous = _runtime.Snapshot.PetName;
        _runtime.Snapshot.PetName = name;
        if (!SaveState("rename"))
        {
            _runtime.Snapshot.PetName = previous;
            return false;
        }
        _log?.Info($"Renamed the pet to '{name}'.");
        Online?.UpdatePet(new PetProfile(name, _runtime.Snapshot.AssetId));
        return true;
    }

    private PetRuntime? RunCreator(CreationWizardWindow wizard, PetTuning tuning)
    {
        PetRuntime? created = null;
        wizard.SaveRequested = (name, variant) =>
        {
            try
            {
                created = CreatePet(name, tuning, variant);
                return true;
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or NotSupportedException or System.Security.SecurityException)
            {
                _log?.Error("Could not save the new pet.", ex);
                return false;
            }
        };
        return wizard.ShowDialog() == true ? created : null;
    }

    private void OnNewPetRequested(object? sender, EventArgs e)
    {
        if (_sheet is null || _tuning is not { } tuning)
        {
            return;
        }

        _autoSaveTimer?.Stop();
        try
        {
            if (!_localization!.Preferences.TutorialCompleted)
            {
                _localization.CompleteTutorial();
            }
            _store!.DeleteForReplacement();
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or InvalidOperationException or NotSupportedException or System.Security.SecurityException)
        {
            _log?.Error("Could not clear the previous pet.", ex);
            _autoSaveTimer?.Start();
            _settings?.ShowReplacementError();
            return;
        }

        _stateWasPersisted = false;
        CloseSecondaryWindows();
        _onlineWindows?.Dispose();
        _onlineWindows = null;
        _postman?.Dispose();
        _postman = null;
        ClosePetWindows();
        _runtime = null;
        _sheet = null;

        var wizard = new CreationWizardWindow(_variants, firstRun: true, PetNameRules.DefaultName, warning: null);
        if (RunCreator(wizard, tuning) is not { } runtime)
        {
            FinishAndShutdown();
            return;
        }
        _sheet = wizard.SelectedSheet!;
        StartSession(runtime, tuning);
        _autoSaveTimer?.Start();
        _log?.Info($"Recreated the pet as '{runtime.Snapshot.PetName}'.");
    }

    private void RequestExitFromTray()
    {
        _postman?.SetHomeReady(false);
        _settings?.Close();

        if (_session is null || !_session.RequestExit())
        {
            FinishAndShutdown();
        }
    }

    private void OnExitTimerTick(object? sender, EventArgs e)
    {
        _exitTimer?.Stop();
        _postman?.SetHomeReady(false);

        if (_session is null || !_session.RequestExit())
        {
            FinishAndShutdown();
        }
    }

    private void OnExitAnimationCompleted(object? sender, EventArgs e) => FinishAndShutdown();

    private void OnAutoSaveTick(object? sender, EventArgs e) => SaveState("autosave");

    private bool SaveState(string reason)
    {
        if (!_stateWasPersisted || _runtime is null || _store is null)
        {
            return false;
        }

        try
        {
            _store.Save(_runtime.ToSnapshot());
            _log?.Info($"Pet state saved ({reason}).");
            return true;
        }
        catch (Exception ex)
        {
            _log?.Error($"Could not save pet state ({reason}).", ex);
            return false;
        }
    }

    private void FinishAndShutdown()
    {
        if (_shutdownStarted)
        {
            return;
        }

        _shutdownStarted = true;
        _postman?.SetHomeReady(false);

        StopAppTimers();
        _log?.Info("Shutdown requested.");

        // Save first: a broken diagnostics report must never cost the pet's state.
        SaveState("shutdown");

        CloseSecondaryWindows();

        if (_paths is not null)
        {
            WriteReport(_paths.FinalReportFile, "final");
        }

        ClosePetWindows();
        Shutdown();
    }

    private void ClosePetWindows()
    {
        StopSession();

        _window?.Close();
        _window = null;

        _bowlWindow?.Close();
        _bowlWindow = null;
        _handWindow?.Close();
        _handWindow = null;
        _ballWindow?.Close();
        _ballWindow = null;
        _bowlEmptyImage = null;

        _tray?.Dispose();
        _tray = null;
    }

    private void StopAppTimers()
    {
        _exitTimer?.Stop();
        _autoSaveTimer?.Stop();
    }

    private void CloseSecondaryWindows()
    {
        _settings?.Close();
        _settings = null;
#if DEBUG
        _debugWindow?.Close();
        _debugWindow = null;
#endif
    }

    private void OnSessionStateChanged(object? sender, string reason)
    {
        SaveState(reason);
        if (_runtime is not null)
        {
            _settings?.UpdateBond(_runtime.Snapshot.Bond);
        }
    }
    private void OnLetterRequested(object? sender, EventArgs e) => _onlineWindows?.ShowCompose();
    private void OnHomeEntered(object? sender, EventArgs e) => _postman?.SetHomeReady(true);

    private void StopSession()
    {
        _postman?.SetHomeReady(false);
        if (_session is null)
        {
            return;
        }

        _session.ExitAnimationCompleted -= OnExitAnimationCompleted;
        _session.StateChanged -= OnSessionStateChanged;
        _session.LetterRequested -= OnLetterRequested;
        _session.EnteringCompleted -= OnHomeEntered;
        _session.Dispose();
        _session = null;
    }

    /// <summary>
    /// Writes a machine-readable diagnostics snapshot. It is produced at startup and
    /// again at shutdown (<paramref name="phase"/> = "final") so the window geometry
    /// and hit-testing can be audited after a real run.
    /// </summary>
    private void WriteReport(string path, string phase)
    {
        if (_log is null || _sheet is null || _window is null || _runtime is null || _assetDirectory is null)
        {
            return;
        }

        try
        {
            DesktopAttachment attachment = _window.Attachment;
            IReadOnlyList<DisplayInfo> displays = _displayLayout.Count > 0 ? _displayLayout : _displayService.GetDisplays();
            DisplayInfo display = _displayService.Primary(displays);
            (int Left, int Top, int Width, int Height) rect = _window.PlacementRect;

            IReadOnlyList<HitTestSample> hitTests = DesktopWindowService.ProbeHitTest(_window.Handle, new[]
            {
                (rect.Left + 3, rect.Top + 3),
                (rect.Left + (rect.Width / 2), rect.Top + (rect.Height / 2)),
                (rect.Left + (rect.Width / 2), rect.Top + rect.Height - 6),
            });

            var report = new
            {
                generatedUtc = DateTimeOffset.UtcNow,
                phase,
                pet = new
                {
                    name = _runtime.Snapshot.PetName,
                    activity = _runtime.Behavior.State.ToString(),
                    satiety = Math.Round(_runtime.Needs.Satiety, 1),
                    happiness = Math.Round(_runtime.Needs.Happiness, 1),
                },
                assets = new
                {
                    directory = _assetDirectory,
                    character = _sheet.Metadata.Character,
                    frameSize = $"{_sheet.FrameWidth}x{_sheet.FrameHeight}",
                    clips = _sheet.Clips.Count,
                    groundRow = _sheet.GroundRow,
                    scale = _window.PhysicalWidth / (double)_sheet.FrameWidth,
                },
                desktop = new
                {
                    mode = attachment.Mode.ToString(),
                    hostClass = attachment.HostClass,
                    hostHandle = $"0x{attachment.HostHandle:X}",
                    detail = attachment.Detail,
                    requestedLayer = _options.DesktopLayer.ToString(),
                    candidates = DesktopWindowService.LastCandidates,
                },
                window = DesktopWindowService.Describe(_window.Handle),
                placement = new
                {
                    floorY = Math.Round(_window.PlacementFloorY, 1),
                    expectedTop = Math.Round(_window.ExpectedTop, 1),
                    hitTests,
                },
                walkArea = new
                {
                    left = Math.Round(_session?.WalkArea.Left ?? 0, 1),
                    right = Math.Round(_session?.WalkArea.Right ?? 0, 1),
                    floorY = Math.Round(_session?.WalkArea.FloorY ?? 0, 1),
                },
                bowl = _bowlWindow is { } bowlWindow && _runtime is { } petRuntime
                    ? new
                    {
                        handle = $"0x{bowlWindow.Handle.ToInt64():X}",
                        rect = FormatRect(new ScreenRect(
                            bowlWindow.ScreenRect.Left,
                            bowlWindow.ScreenRect.Top,
                            bowlWindow.ScreenRect.Width,
                            bowlWindow.ScreenRect.Height)),
                        hitTests = DesktopWindowService.ProbeHitTest(bowlWindow.Handle, new[]
                        {
                            (bowlWindow.ScreenRect.Left + (bowlWindow.ScreenRect.Width / 2),
                             bowlWindow.ScreenRect.Top + (bowlWindow.ScreenRect.Height / 2)),
                            (bowlWindow.ScreenRect.Left + 1, bowlWindow.ScreenRect.Top + 1),
                        }),
                        food = Math.Round(petRuntime.Bowl.Food, 1),
                        filled = petRuntime.Bowl.HasFood,
                    }
                    : null,
                ball = _ballWindow is { } ballWindow && ballWindow.IsVisible
                    ? new
                    {
                        handle = $"0x{ballWindow.Handle.ToInt64():X}",
                        rect = FormatRect(new ScreenRect(
                            ballWindow.ScreenRect.Left,
                            ballWindow.ScreenRect.Top,
                            ballWindow.ScreenRect.Width,
                            ballWindow.ScreenRect.Height)),
                    }
                    : null,
                taskbar = _session?.ShellBar is { } bar
                    ? new
                    {
                        handle = $"0x{bar.Handle:X}",
                        className = bar.ClassName,
                        rect = FormatRect(bar.Rect),
                        revealed = bar.Revealed,
                        note = bar.Note,
                    }
                    : null,
                display = new
                {
                    device = display.DeviceName,
                    primary = display.IsPrimary,
                    bounds = FormatRect(display.Bounds),
                    workArea = FormatRect(display.WorkArea),
                    dpiScale = _window.DpiScale,
                },
            };

            File.WriteAllText(path, JsonSerializer.Serialize(report, ReportJsonOptions));
            _log.Info($"Diagnostics report ({phase}) written to {path}.");
        }
        catch (Exception ex)
        {
            _log.Warn($"Could not write the diagnostics report ({phase}): {ex.Message}");
        }
    }

    private static string FormatRect(ScreenRect rect) => $"{rect.X},{rect.Y} {rect.Width}x{rect.Height}";

    private void OnDispatcherUnhandledException(object sender, DispatcherUnhandledExceptionEventArgs e)
    {
        _log?.Error("Unhandled UI exception.", e.Exception);
        e.Handled = true;

        PocketDialog.ShowMessage(
            Localization.Text("FatalError") + Environment.NewLine + Environment.NewLine +
            Localization.Text("LogPath") + Environment.NewLine + _log?.FilePath,
            "Petty");

        FinishAndShutdown();
    }

    private void OnDomainUnhandledException(object sender, UnhandledExceptionEventArgs e) => _log?.Error("Unhandled exception.", e.ExceptionObject as Exception);
}

