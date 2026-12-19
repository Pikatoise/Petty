using System.IO;
using System.Reflection;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Petty.App;
using Petty.App.Sprites;
using Petty.App.Views;
using Petty.Core.Diagnostics;
using Petty.Core.Domain;
using Petty.Core.Preferences;
using Localization = Petty.App.Localization;

internal static class AdaptiveLayoutVerification
{
    private static readonly MethodInfo Fit = typeof(App).Assembly.GetType("Petty.App.Views.AdaptiveWindowLayout")!
        .GetMethod("Fit", BindingFlags.Static | BindingFlags.NonPublic)!;

    public static void Check(IReadOnlyList<SpriteVariant> variants, string output, string language)
    {
        Type localizationType = typeof(App).Assembly.GetType("Petty.App.Localization")!;
        object localization = Activator.CreateInstance(localizationType,
            new PreferencesStore(Path.Combine(output, "layout-preferences.json")), new UserPreferences(language))!;
        var settings = (SettingsWindow)Activator.CreateInstance(typeof(SettingsWindow),
            BindingFlags.Instance | BindingFlags.NonPublic, null,
            ["Milo", "cat", variants[0].BreedId, localization, new VerificationLog()], null)!;
        settings.SetPortrait(SpriteSheetLoader.Load(variants[0].Directory, variants[0].AssetId).GetClip("idle")[0].Image);
        typeof(SettingsWindow).GetMethod("UpdateBond", BindingFlags.Instance | BindingFlags.NonPublic)!
            .Invoke(settings, [default(PetBond)]);
        var wizard = new CreationWizardWindow(variants, true, "Milo", null);
        var tray = new TrayPopupWindow();
        tray.SetNeeds(Needs.Full);
#if DEBUG
        CheckDebugViewport(output);
#endif
        Window[] windows = [settings, settings.CreateLicensesWindow(), wizard, new ConfirmNewPetWindow { PetName = { Text = "Milo" } }, tray];
        try
        {
            foreach (Window window in windows)
            {
                double preferred = window.Width;
                foreach ((string name, Size area) in new[]
                {
                    ("fhd", new Size(1904, 1024)),
                    // 4K at 200% has the same DIP budget as Full HD at 100%.
                    ("4k-200", new Size(1904, 1024)),
                    ("compact", new Size(340, 260)),
                })
                {
                    Fit.Invoke(null, [window, area, preferred]);
                    if (window is CreationWizardWindow creator)
                    {
                        Require(creator.Width == Math.Min(292.5, area.Width), "Pocket creator must fit the work area.");
                    }
                    Require(window.MaxHeight <= area.Height && window.MaxWidth <= area.Width, "Window exceeds its DIP work area.");
                    if (double.IsFinite(preferred))
                    {
                        Require(window.Width == Math.Min(preferred, area.Width), "Normal window size changed or did not shrink.");
                    }

                    window.ApplyTemplate();
                    var content = (FrameworkElement)VisualTreeHelper.GetChild(window, 0);
                    double width = double.IsFinite(window.Width) ? window.Width : Math.Min(200, area.Width);
                    double height = Math.Min(area.Height - (window.WindowStyle == WindowStyle.None ? 0 : 40), 740);
                    content.Measure(new Size(width, height));
                    height = Math.Min(height, content.DesiredSize.Height);
                    content.Arrange(new Rect(0, 0, width, height));
                    content.UpdateLayout();
                    if (window == settings && name == "fhd")
                    {
                        Size initial = content.RenderSize;
                        settings.AppTab.IsChecked = true;
                        content.UpdateLayout();
                        Require(initial == content.RenderSize, "App tab changed the settings viewport.");
                        Save(content, window.Background, Path.Combine(output, $"layout-{language}-settings-app.png"));
                        settings.PetTab.IsChecked = true;
                        content.UpdateLayout();
                    }
                    ScrollViewer scroll = FindScroll((FrameworkElement)window.Content);
                    if (name == "compact" && window is SettingsWindow or CreationWizardWindow)
                    {
                        Require(scroll.ScrollableHeight > 0, "Constrained dialog did not make its lower controls scrollable.");
                        scroll.ScrollToEnd();
                        content.UpdateLayout();
                        Require(scroll.VerticalOffset > 0, "Constrained dialog cannot scroll to its final actions.");
                        Save(content, window.Background, Path.Combine(output, $"layout-{language}-{window.GetType().Name}-{name}-bottom.png"));
                        scroll.ScrollToHome();
                        content.UpdateLayout();
                    }
                    Save(content, window.Background, Path.Combine(output, $"layout-{language}-{window.GetType().Name}-{name}.png"));
                }
            }
            CheckExplicitSave(settings, (Localization)localization, language, output);
        }
        finally
        {
            foreach (Window window in windows)
            {
                window.Close();
            }
            var strings = (ResourceDictionary)localizationType.GetField("_strings", BindingFlags.Instance | BindingFlags.NonPublic)!.GetValue(localization)!;
            Application.Current.Resources.MergedDictionaries.Remove(strings);
        }
    }

#if DEBUG
    private static void CheckDebugViewport(string output)
    {
        var runtime = Petty.Core.Runtime.PetRuntime.CreateNew("Preview", PetTuning.Default, DateTimeOffset.UtcNow);
        var window = new DebugWindow(runtime, () => null, new DebugTuning(),
            new DebugTuningStore(Path.Combine(output, "preview-debug.json")), _ => { }, () => true)
        {
            ShowActivated = false,
            ShowInTaskbar = false,
            Opacity = 0
        };
        try
        {
            window.Show();
            window.Dispatcher.Invoke(() => { }, System.Windows.Threading.DispatcherPriority.ApplicationIdle);
            var scroll = (ScrollViewer)window.Content;
            var panel = (StackPanel)scroll.Content;
            Size initial = window.RenderSize;
            double width = panel.ActualWidth;
            Expander[] sections = panel.Children.OfType<Expander>().ToArray();
            Require(sections.Length > 0 && initial.Height > 0, "Missing developer sections.");
            foreach (bool expanded in new[] { true, false })
            {
                foreach (Expander section in sections)
                {
                    section.IsExpanded = expanded;
                    window.UpdateLayout();
                    Require(initial == window.RenderSize && width == panel.ActualWidth, "Developer panel resized.");
                }
                if (expanded)
                {
                    scroll.ScrollToEnd();
                    window.UpdateLayout();
                    Require(scroll.VerticalOffset > 0, "Expanded settings must scroll.");
                }
                Require(scroll.VerticalOffset <= scroll.ScrollableHeight, "Collapsed sections left a blank viewport.");
            }
        }
        finally
        {
            window.Close();
        }
    }
#endif

    private static void CheckExplicitSave(SettingsWindow settings, Localization localization, string language, string output)
    {
        string? saved = null;
        settings.RenameRequested += value => { saved = value; return true; };
        settings.UpdateBond(new PetBond(PetBond.Close, null, false));
        settings.NameBox.Text = "Draft";
        settings.AppTab.IsChecked = true;
        string target = language == "en" ? "ru" : "en";
        Require(settings.AppPanel.Visibility == Visibility.Visible && settings.PetPanel.Visibility == Visibility.Hidden,
            "App settings should retain the pet tab's footprint.");
        settings.LanguageSelector.SelectedIndex = target == "ru" ? 1 : 2;
        settings.AutostartCheck.IsChecked = false;
        settings.PetTab.IsChecked = true;
        Require(saved is null && settings.NameBox.Text == "Draft" && localization.Preferences == new UserPreferences(language),
            "Switching Pocket tabs committed or discarded a draft.");
        settings.SaveNameButton.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Require(saved == "Draft" && localization.Preferences.Language == language, "Saving a name changed app preferences.");
        settings.AppTab.IsChecked = true;
        Require(settings.SaveAppButton.IsEnabled, "Edited preferences cannot be saved.");
        settings.SaveAppButton.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        var store = new PreferencesStore(Path.Combine(output, "layout-preferences.json"));
        Require(store.Load() == new UserPreferences(target, false) && !settings.SaveAppButton.IsEnabled,
            "Explicit save did not persist language and autostart together.");
        settings.AutostartCheck.IsChecked = true;
        settings.PetTab.IsChecked = true;
        settings.NameBox.Text = "Discard";
        settings.Close();
        Require(saved == "Draft" && !store.Load().Autostart, "Closing settings committed a draft.");
    }

    private static ScrollViewer FindScroll(DependencyObject root)
    {
        if (root is TextBox box && box.Template.FindName("PART_ContentHost", box) is ScrollViewer host)
        {
            return host;
        }
        if (root is ScrollViewer scroll)
        {
            return scroll;
        }
        for (int i = 0; i < VisualTreeHelper.GetChildrenCount(root); i++)
        {
            DependencyObject child = VisualTreeHelper.GetChild(root, i);
            if (child is ScrollViewer found)
            {
                return found;
            }
        }
        throw new InvalidOperationException("Adaptive dialog has no scrolling content.");
    }

    private static void Save(FrameworkElement content, Brush background, string path)
    {
        var image = new RenderTargetBitmap((int)Math.Ceiling(content.ActualWidth), (int)Math.Ceiling(content.ActualHeight), 96, 96, PixelFormats.Pbgra32);
        var backdrop = new DrawingVisual();
        using (DrawingContext drawing = backdrop.RenderOpen())
        {
            drawing.DrawRectangle(background, null, new Rect(0, 0, content.ActualWidth, content.ActualHeight));
        }
        image.Render(backdrop);
        image.Render(content);
        var encoder = new PngBitmapEncoder();
        encoder.Frames.Add(BitmapFrame.Create(image));
        using FileStream stream = File.Create(path);
        encoder.Save(stream);
    }

    private static void Require(bool condition, string message)
    {
        if (!condition)
        {
            throw new InvalidOperationException(message);
        }
    }

    private sealed class VerificationLog : IAppLog
    {
        public void Info(string message)
        {
        }
        public void Warn(string message)
        {
        }
        public void Error(string message, Exception? exception = null) => throw new InvalidOperationException(message, exception);
    }
}
