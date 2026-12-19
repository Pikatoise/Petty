using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows;
using System.Windows.Forms;
using System.Windows.Interop;
using System.Windows.Threading;
using Microsoft.Win32;
using Petty.App;
using Petty.App.Views;
using Petty.Core.Domain;
using Petty.Core.Persistence;
using Petty.Core.Preferences;
using Petty.Core.Runtime;
using Forms = System.Windows.Forms;

internal static partial class Program
{
    private const BindingFlags PrivateInstance = BindingFlags.Instance | BindingFlags.NonPublic;
    private static readonly Type Autostart = typeof(App).Assembly.GetType("Petty.App.Desktop.AutostartService", throwOnError: true)!;

    [STAThread]
    private static int Main()
    {
        if (Environment.GetEnvironmentVariable("PETTY_VERIFY_TUTORIAL_SCENARIO") is { } tutorialScenario)
        {
            return CheckTutorialStartup(tutorialScenario);
        }
        if (Environment.GetEnvironmentVariable("PETTY_VERIFY_TUTORIAL") == "1")
        {
            return CheckTutorialScenarios();
        }
        if (Environment.GetEnvironmentVariable("PETTY_PROFILE") == "1")
        {
            return Profile();
        }

        string output = Path.GetFullPath(Path.Combine("artifacts", "verification", "windows", Guid.NewGuid().ToString("N")));
        Directory.CreateDirectory(output);
        CheckAutostart(output);
        Require(typeof(App).Assembly.GetType("Petty.App.Views.DebugWindow") is null, "Use Release: developer UI must be absent.");
        string data = Path.Combine(output, "isolated data");
        var store = new PetStateStore(Path.Combine(data, "pet-state.json"), PetTuning.Default);
        bool missingAsset = Environment.GetEnvironmentVariable("PETTY_VERIFY_MISSING_ASSET") == "1";
        PetSnapshot snapshot = PetRuntime.CreateNew("WindowsCheck", PetTuning.Default, DateTimeOffset.UtcNow).ToSnapshot();
        if (missingAsset)
        {
            snapshot.AssetId = "missing-verification-asset";
        }

        store.Save(snapshot);
        string originalState = File.ReadAllText(Path.Combine(data, "pet-state.json"));
        Environment.SetEnvironmentVariable("PETTY_DATA_DIR", data);
        bool sessionEnding = Environment.GetEnvironmentVariable("PETTY_VERIFY_SESSION_ENDING") == "1";
        var app = new App();
        app.InitializeComponent();
        int phase = 0;
        var timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
        Exception? failure = null;
        object? completedSession = null;
        object? completedWatcher = null;
        var started = Stopwatch.StartNew();
        TimeSpan endingAt = TimeSpan.Zero;
        app.Startup += (_, _) => timer.Start();
        timer.Tick += (_, _) =>
        {
            try
            {
                if (missingAsset)
                {
                    bool dismissed = false;
                    EnumThreadWindows(GetCurrentThreadId(), (hwnd, _) =>
                    {
                        var name = new StringBuilder(64);
                        GetClassName(hwnd, name, name.Capacity);
                        if (name.ToString() != "#32770")
                        {
                            return true;
                        }

                        dismissed = true;
                        SendMessage(hwnd, 0x111, new IntPtr(7), IntPtr.Zero); // WM_COMMAND / IDNO
                        return false;
                    }, IntPtr.Zero);
                    Require(dismissed, "Missing-asset recovery prompt was not shown.");
                    timer.Stop();
                    return;
                }
                if (phase++ == 0)
                {
                    Require(Get(app, "_session") is not null, "Pet session did not start.");
                    using (Process second = Process.Start(new ProcessStartInfo(Path.Combine(AppContext.BaseDirectory, "Petty.exe")) { UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden })!)
                    {
                        Require(second.WaitForExit(3000) && second.ExitCode == 3, "Second instance did not exit promptly with code 3.");
                    }

                    var runtime = (PetRuntime)Get(app, "_runtime")!;
                    runtime.Snapshot.Bond = runtime.Snapshot.Bond with
                    {
                        Points = PetBond.Close - 1
                    };
                    Invoke(app, "ShowSettings");
                    var settings = (SettingsWindow)Get(app, "_settings")!;
                    var nameBox = (System.Windows.Controls.TextBox)settings.FindName("NameBox");
                    settings.UpdateLayout();
                    settings.Dispatcher.Invoke(() => { }, DispatcherPriority.ApplicationIdle);
                    Screen screen = Forms.Screen.PrimaryScreen!;
                    System.Drawing.Rectangle bounds = screen.Bounds;
                    System.Drawing.Rectangle work = screen.WorkingArea;
                    Point origin = settings.PointToScreen(new Point());
                    Point corner = settings.PointToScreen(new Point(settings.ActualWidth, settings.ActualHeight));
                    double width = corner.X - origin.X;
                    double height = corner.Y - origin.Y;
                    double left = Math.Clamp(bounds.Left + (bounds.Width - width) / 2, work.Left + 8, Math.Max(work.Left + 8, work.Right - 8 - width));
                    double top = Math.Clamp(bounds.Top + (bounds.Height - height) / 2, work.Top + 8, Math.Max(work.Top + 8, work.Bottom - 8 - height));
                    Console.WriteLine($"Settings origin {origin}, size {width} x {height}, expected {left}, {top}. Screen {bounds}, work area {work}.");
                    Require(Math.Abs(origin.X - left) <= 1 && Math.Abs(origin.Y - top) <= 1, "Settings did not open at the screen center.");
                    Size initialSize = settings.RenderSize;
                    foreach (string tab in new[] { "AppTab", "PetTab" })
                    {
                        var control = (System.Windows.Controls.RadioButton)settings.FindName(tab);
                        control.IsChecked = true;
                        control.Focus();
                        settings.UpdateLayout();
                        Require(initialSize == settings.RenderSize && settings.SizeToContent == SizeToContent.Manual,
                            "Changing tabs resized the settings window.");
                    }
                    CheckRenameAccess(app, settings, nameBox, runtime, store);
                    settings.WindowState = WindowState.Minimized;
                    Invoke(settings, "OnBond", null, new RoutedEventArgs());
                    Require(settings.WindowState == WindowState.Normal, "A notification must restore its minimized owner.");
                    var popup = (System.Windows.Controls.Primitives.Popup)settings.Template.FindName("Feedback", settings);
                    var rows = (System.Windows.Controls.StackPanel)settings.Template.FindName("FeedbackRows", settings);
                    Require(popup.IsOpen && rows.Children.Count == 3, "Bond notice should display all three levels.");
                    Invoke(settings, "ShowAutostartError");
                    Require(((System.Windows.Controls.TextBlock)settings.FindName("ProgramStatusText")).Text == app.FindResource("AutostartError") as string,
                        "Silent autostart error feedback is missing.");
                    object? oldStore = Get(app, "_store");
                    string blockedPath = Path.Combine(data, "blocked-state-path");
                    Directory.CreateDirectory(blockedPath);
                    typeof(App).GetField("_store", PrivateInstance)!.SetValue(app, new PetStateStore(blockedPath));
                    nameBox.Text = "UnsavedName";
                    Require(Invoke(settings, "SaveName") is false, "Failed rename was accepted.");
                    Require(((System.Windows.Controls.TextBlock)settings.FindName("StatusText")).Text == app.FindResource("PetSaveError") as string,
                        "Failed rename was presented as saved.");
                    Require(runtime.Snapshot.PetName == "RenamedPet", "Failed rename changed the running identity.");
                    nameBox.Text = "RenamedPet";
                    Require(Invoke(settings, "SaveName") is true, "Restoring the unchanged name should not write state.");
                    object? oldSession = Get(app, "_session");
                    object? oldWindow = Get(app, "_window");
                    Invoke(app, "OnNewPetRequested", null, EventArgs.Empty);
                    Require(ReferenceEquals(oldSession, Get(app, "_session")) && ReferenceEquals(oldWindow, Get(app, "_window")),
                        "Failed replacement disposed the current pet.");
                    Require(runtime.Snapshot.PetName == "RenamedPet", "Failed replacement changed identity.");
                    typeof(App).GetField("_store", PrivateInstance)!.SetValue(app, oldStore);
                    Require(((System.Windows.Controls.TextBlock)settings.FindName("StatusText")).Text == app.FindResource("ReplacementError") as string, "Missing deletion failure feedback.");
                    app.Dispatcher.BeginInvoke(DispatcherPriority.Background, () =>
                    {
                        Require(Get(app, "_session") is null && Get(app, "_settings") is null && Get(app, "_window") is null,
                            "Replacement did not stop the old session before opening the creator.");
                        Require(((PetStateStore)oldStore!).Load().Status == LoadStatus.Missing, "Old pet is still recoverable.");
                        CreationWizardWindow creator = app.Windows.OfType<CreationWizardWindow>().Single();
                        ((System.Windows.Controls.TextBox)creator.FindName("NameBox")).Text = "WindowsCheck";
                        ((System.Windows.Controls.Button)creator.FindName("NextCoatButton")).RaiseEvent(new RoutedEventArgs(System.Windows.Controls.Button.ClickEvent));
                        Invoke(creator, "OnCreate", null, new RoutedEventArgs());
                    });
                    Invoke(app, "OnNewPetRequested", null, EventArgs.Empty);
                    Require(!ReferenceEquals(oldSession, Get(app, "_session")), "Successful replacement kept the previous session.");
                    CheckStoppedSession(oldSession!);
                    CheckDesktopRecovery(app);
                    completedWatcher = Get(app, "_shellWatcher");
                    CheckBowlDragging(app);
                    object session = Get(app, "_session")!;
                    var hover = (DispatcherTimer)Get(session, "_hoverTimer")!;
                    var menu = (InteractionMenuWindow)Get(session, "_menu")!;
                    menu.Show();
                    hover.Stop();
                    session.GetType().GetMethod("RestoreShell")!.Invoke(session, null);
                    Require(!menu.IsVisible && hover.IsEnabled, "Shell recovery did not resume hidden-menu hover detection.");
                    object tray = Get(app, "_tray")!;
                    Invoke(tray, "OnMouseUp", null, new Forms.MouseEventArgs(Forms.MouseButtons.Right, 1, 0, 0, 0));
                    Require(Get(tray, "_popup") is not null, "Tray popup did not open.");
                    object watcher = Get(app, "_shellWatcher")!;
                    var source = (HwndSource)Get(watcher, "_source")!;
                    SendMessage(source.Handle, RegisterWindowMessage("TaskbarCreated"), IntPtr.Zero, IntPtr.Zero);
                    return;
                }
                timer.Stop();
                object service = Get(app, "_tray")!;
                Require(Get(service, "_popup") is null, "Shell recovery left a stale tray popup.");
                Require(File.ReadAllText(Path.Combine(data, "petty.log")).Contains("desktop windows reattached"), "Shell notification was not processed.");
                Invoke(service, "OnMouseUp", null, new Forms.MouseEventArgs(Forms.MouseButtons.Right, 1, 0, 0, 0));
                Require(Get(service, "_popup") is TrayPopupWindow trayPopup &&
                    !((System.Windows.Controls.Button)trayPopup.FindName("NetworkButton")).IsKeyboardFocused,
                    "Tray popup could not reopen without selecting Network.");
                service.GetType().GetMethod("ClosePopup")!.Invoke(service, null);
                foreach (PetWindow pet in app.Windows.OfType<PetWindow>())
                {
                    Require(!pet.Topmost && !pet.ShowInTaskbar, "Desktop window flags changed.");
                }

                endingAt = started.Elapsed;
                completedSession = Get(app, "_session");
                if (sessionEnding)
                {
                    var e = (SessionEndingCancelEventArgs)Activator.CreateInstance(typeof(SessionEndingCancelEventArgs),
                        BindingFlags.Instance | BindingFlags.NonPublic, null, [ReasonSessionEnding.Logoff], null)!;
                    Invoke(app, "OnSessionEnding", e);
                    Require(!e.Cancel, "Session ending was cancelled.");
                    // WPF normally follows the non-cancelled event with Shutdown.
                    app.Shutdown();
                }
                else
                {
                    Invoke(app, "RequestExitFromTray");
                }
            }
            catch (Exception ex)
            {
                failure = ex;
                timer.Stop();
                app.Shutdown(1);
            }
        };
        int result = app.Run();
        if (failure is not null)
        {
            throw new InvalidOperationException("Windows lifecycle verification failed.", failure);
        }

        Require(result == 0, "App returned a failure code.");
        foreach (string field in new[] { "_session", "_window", "_bowlWindow", "_ballWindow", "_handWindow", "_tray", "_shellWatcher", "_singleInstance" })
        {
            Require(Get(app, field) is null, $"Shutdown retained {field}.");
        }
        if (missingAsset)
        {
            Require(File.ReadAllText(Path.Combine(data, "pet-state.json")) == originalState, "Recovery decline changed the existing save.");
            Require(!File.ReadAllText(Path.Combine(data, "petty.log")).Contains("Autostart synchronized"), "Failed startup registered autostart.");
            Console.WriteLine($"PASS: missing appearance recovery declined; save untouched. {output}");
            return 0;
        }
        CheckStoppedSession(completedSession!);
        Require(!((DispatcherTimer)Get(completedWatcher!, "_desktopTimer")!).IsEnabled,
            "Disposed shell watcher still polls desktop z-order.");
        Require(store.Load().Snapshot?.PetName == "WindowsCheck", "Saved pet did not reload.");
        string log = File.ReadAllText(Path.Combine(data, "petty.log"));
        Require(log.Contains("Autostart integration skipped"), "Isolated startup touched registry integration.");
        Require(log.Contains(sessionEnding ? "Pet state saved (session-ending)" : "Pet state saved (shutdown)"), "Final save missing.");
        Require(sessionEnding ? !log.Contains("-> Exiting") : log.Contains("-> Exiting"), "Wrong departure policy.");
        if (sessionEnding)
        {
            Require(started.Elapsed - endingAt < TimeSpan.FromSeconds(2), "Session ending waited too long.");
        }

        Console.WriteLine($"PASS: isolated registry, shell broadcast, tray reopen, {(sessionEnding ? "fast session ending" : "animated exit")}, saved state. {output}");
        return 0;
    }

    private static void CheckStoppedSession(object session)
    {
        Require(Get(session, "_disposed") is true, "Session was not disposed.");
        foreach (string field in new[] { "_frameTimer", "_simulationTimer", "_hoverTimer", "_shellBarTimer" })
        {
            Require(!((DispatcherTimer)Get(session, field)!).IsEnabled, $"Disposed session still runs {field}.");
        }
        Require(Get(session, "_menu") is null, "Disposed session retained its menu.");
        Require(Get(session, "StateChanged") is null && Get(session, "ExitAnimationCompleted") is null && Get(session, "LetterRequested") is null && Get(session, "EnteringCompleted") is null,
            "Stopped session retained application callbacks.");
    }

    private static void CheckAutostart(string output)
    {
        string path = @"Software\PettyVerification\" + Guid.NewGuid().ToString("N");
        string first = Path.Combine(output, "folder with spaces", "Petty.exe");
        string moved = Path.Combine(output, "moved folder", "Petty.exe");
        Directory.CreateDirectory(Path.GetDirectoryName(first)!);
        Directory.CreateDirectory(Path.GetDirectoryName(moved)!);
        File.WriteAllText(first, "test executable path");
        File.WriteAllText(moved, "test executable path");
        MethodInfo apply = Autostart.GetMethod("Apply", BindingFlags.Static | BindingFlags.NonPublic)!;
        try
        {
            using RegistryKey key = Registry.CurrentUser.CreateSubKey(path);
            apply.Invoke(null, [key, true, first]);
            Require(key.GetValue("Petty") as string == $"\"{first}\"", "Fresh autostart command is not quoted.");
            using (RegistryKey readOnly = Registry.CurrentUser.OpenSubKey(path, writable: false)!)
            {
                apply.Invoke(null, [readOnly, true, first]); // Must not write an unchanged value.
                ExpectFailure(() => apply.Invoke(null, [readOnly, true, moved]), typeof(UnauthorizedAccessException));
            }
            apply.Invoke(null, [key, true, moved]);
            Require(key.GetValue("Petty") as string == $"\"{moved}\"", "Moved executable was not repaired.");
            key.DeleteValue("Petty");
            apply.Invoke(null, [key, true, moved]);
            Require(key.GetValue("Petty") is not null, "Missing startup value was not repaired.");
            var preferences = new PreferencesStore(Path.Combine(output, "preferences.json"));
            preferences.Save(new UserPreferences(Autostart: false));
            apply.Invoke(null, [key, preferences.Load().Autostart, moved]);
            apply.Invoke(null, [key, preferences.Load().Autostart, moved]);
            Require(key.GetValue("Petty") is null, "Disabled autostart was re-enabled.");
            ExpectFailure(() => apply.Invoke(null, [key, true, "relative.exe"]), typeof(IOException));
            Require(key.GetValue("Petty") is null, "Invalid path mutated startup registration.");
        }
        finally { Registry.CurrentUser.DeleteSubKeyTree(path, throwOnMissingSubKey: false); }
    }

    private static void CheckRenameAccess(App app, SettingsWindow settings, System.Windows.Controls.TextBox nameBox, PetRuntime runtime, PetStateStore store)
    {
        Require(nameBox.IsReadOnly && nameBox.Text == "WindowsCheck", "Settings did not show the locked name at eight points.");
        Require(Invoke(app, "OnRenameRequested", "LockedName") is false, "Direct rename bypassed the bond requirement.");

        SetBond(PetBond.Close);
        Require(!nameBox.IsReadOnly, "Name did not unlock in open settings at nine points.");
        nameBox.Text = "RenamedPet";
        Require(Invoke(settings, "SaveName") is true && store.Load().Snapshot?.PetName == "RenamedPet", "Unlocked rename did not save.");

        nameBox.Text = "PendingName";
        nameBox.MoveFocus(new System.Windows.Input.TraversalRequest(System.Windows.Input.FocusNavigationDirection.Next));
        Require(store.Load().Snapshot?.PetName == "RenamedPet", "Editing or leaving the name field saved a draft.");
        SetBond(PetBond.Close - 1);
        Require(nameBox.IsReadOnly && nameBox.Text == "RenamedPet",
            "Relocking the name did not cancel the pending edit.");
        Require(store.Load().Snapshot?.PetName == "RenamedPet", "Relocking changed the saved name.");
        SetBond(PetBond.Close);

        void SetBond(int points)
        {
            runtime.Snapshot.Bond = runtime.Snapshot.Bond with
            {
                Points = points
            };
            Invoke(app, "OnSessionStateChanged", null, "verification-bond");
        }
    }

    private static object? Get(object target, string field) => target.GetType().GetField(field, PrivateInstance)!.GetValue(target);
    private static object? Invoke(object target, string method, params object?[] args) => target.GetType().GetMethod(method, PrivateInstance)!.Invoke(target, args);
    private static void Require(bool condition, string message)
    {
        if (!condition)
        {
            throw new InvalidOperationException(message);
        }
    }
    private static void ExpectFailure(Action action, Type expected)
    {
        try
        {
            action();
        }
        catch (TargetInvocationException ex) when (ex.InnerException?.GetType() == expected) { return; }
        throw new InvalidOperationException($"Expected {expected.Name}.");
    }

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern uint RegisterWindowMessage(string message);
    [DllImport("user32.dll")]
    private static extern IntPtr SendMessage(IntPtr hwnd, uint message, IntPtr wParam, IntPtr lParam);
    private delegate bool EnumThreadWindowProc(IntPtr hwnd, IntPtr lParam);
    [DllImport("user32.dll")]
    private static extern bool EnumThreadWindows(uint threadId, EnumThreadWindowProc callback, IntPtr lParam);
    [DllImport("kernel32.dll")]
    private static extern uint GetCurrentThreadId();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr hwnd, StringBuilder text, int maxCount);
}
