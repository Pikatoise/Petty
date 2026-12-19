using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Input;
using System.Windows.Media;

namespace Petty.App.Resources;

public partial class Pocket : ResourceDictionary
{
    public Pocket() => InitializeComponent();

    public static readonly DependencyProperty NoticeProperty = DependencyProperty.RegisterAttached(
        "Notice", typeof(string), typeof(Pocket), new PropertyMetadata(string.Empty, NoticeChanged));

    public static string GetNotice(DependencyObject control) => (string)control.GetValue(NoticeProperty);
    public static void SetNotice(DependencyObject control, string value) => control.SetValue(NoticeProperty, value);

    private static void NoticeChanged(DependencyObject sender, DependencyPropertyChangedEventArgs args)
    {
        if (sender is TextBlock { IsLoaded: true } source)
        {
            Present(source);
        }
    }

    private void NoticeLoaded(object sender, RoutedEventArgs e)
    {
        var source = (TextBlock)sender;
        var window = Window.GetWindow(source);
        if (window is null || !window.IsVisible)
        {
            return;
        }
        source.Visibility = Visibility.Collapsed;
        window.Deactivated -= HideFeedback;
        window.Deactivated += HideFeedback;
        window.LocationChanged -= HideFeedback;
        window.LocationChanged += HideFeedback;
        Present(source);
    }

    private static Popup? Feedback(Window window) => window.Template?.FindName("Feedback", window) as Popup;

    private static void Present(TextBlock source)
    {
        if (Window.GetWindow(source) is not { IsVisible: true } window || Feedback(window) is not { } popup)
        {
            return;
        }
        if (string.IsNullOrEmpty(source.Text))
        {
            if (ReferenceEquals(popup.Tag, source))
            {
                popup.IsOpen = false;
            }
            return;
        }
        if (window.WindowState == WindowState.Minimized)
        {
            window.WindowState = WindowState.Normal;
            window.Activate();
            window.UpdateLayout();
        }
        popup.IsOpen = false;
        popup.Tag = source;
        var rows = (StackPanel)window.Template.FindName("FeedbackRows", window);
        rows.Children.Clear();
        NoticeKind kind = source.Tag is NoticeKind value ? value : NoticeKind.Error;
        if (kind == NoticeKind.Bond && source.DataContext is IEnumerable<(bool Unlocked, string Label)> levels)
        {
            foreach ((bool Unlocked, string Label) level in levels)
            {
                AddRow(level.Unlocked ? NoticeKind.Success : NoticeKind.Locked, level.Label);
            }
        }
        else
        {
            AddRow(kind, source.Text);
        }
        System.Windows.Automation.AutomationProperties.SetName(rows, source.Text);
        popup.CustomPopupPlacementCallback = (size, target, _) =>
        {
            double left = target.Width / 2 - size.Width + 40 * VisualTreeHelper.GetDpi(window).DpiScaleX;
            return [
                new CustomPopupPlacement(new Point(left, -size.Height), PopupPrimaryAxis.Horizontal),
                new CustomPopupPlacement(new Point(left, target.Height), PopupPrimaryAxis.Horizontal)
            ];
        };

        void AddRow(NoticeKind icon, string message)
        {
            var row = new DockPanel { Margin = new Thickness(0, rows.Children.Count == 0 ? 0 : 6, 0, 0) };
            var glyph = new System.Windows.Shapes.Path
            {
                Width = 20,
                Height = 20,
                Stretch = Stretch.Uniform,
                Margin = new Thickness(0, 0, 8, 0),
                Fill = icon switch
                {
                    NoticeKind.Success => Brushes.DarkGreen,
                    NoticeKind.Warning => Brushes.DarkGoldenrod,
                    _ => Brushes.Brown
                },
                Data = Geometry.Parse(icon switch
                {
                    NoticeKind.Success => "M0 8H4V12H8V8H12V4H16V0H20V6H16V10H12V14H8V18H4V14H0Z",
                    NoticeKind.Locked => "M0 0H5V5H10V0H15V5H10V10H15V15H10V10H5V15H0V10H5V5H0Z",
                    _ => "F0 M4 0H16V2H18V4H20V16H18V18H16V20H4V18H2V16H0V4H2V2H4Z M8 3H12V11H8Z M8 13H12V17H8Z"
                })
            };
            row.Children.Add(glyph);
            row.Children.Add(new TextBlock
            {
                Text = message,
                FontFamily = (FontFamily)window.FindResource("PocketFont"),
                FontSize = 14,
                Padding = new Thickness(0, 4, 0, 3),
                LineHeight = 22,
                Foreground = new SolidColorBrush(Color.FromRgb(32, 25, 33)),
                VerticalAlignment = VerticalAlignment.Center,
                TextWrapping = TextWrapping.Wrap
            });
            TextOptions.SetTextFormattingMode(row, TextFormattingMode.Ideal);
            rows.Children.Add(row);
        }
        popup.IsOpen = true;
    }

    private void FeedbackOpened(object sender, EventArgs e)
    {
        var popup = (Popup)sender;
        if (popup.TemplatedParent is Window window && popup.PlacementTarget is FrameworkElement speaker)
        {
            var frame = (NoticeFrame)window.Template.FindName("BubbleFrame", window);
            frame.AimAt(speaker);
        }
    }

    private static void HideFeedback(object? sender, EventArgs e)
    {
        if (sender is Window window && Feedback(window) is { } popup)
        {
            popup.IsOpen = false;
        }
    }

    private void WindowKey(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.Escape && Feedback((Window)sender) is { IsOpen: true } popup)
        {
            popup.IsOpen = false;
            e.Handled = true;
        }
    }

    private void Dismiss(object sender, MouseButtonEventArgs e) => HideFeedback(sender, e);

    private void CloseNotice(object sender, MouseButtonEventArgs e)
    {
        if (((Border)sender).TemplatedParent is Window window)
        {
            HideFeedback(window, e);
        }
    }

    private void DragHeader(object sender, MouseButtonEventArgs e)
    {
        if (e.LeftButton == MouseButtonState.Pressed)
        {
            Window.GetWindow((DependencyObject)sender)?.DragMove();
        }
    }

    private void CloseWindow(object sender, RoutedEventArgs e)
    {
        var window = Window.GetWindow((DependencyObject)sender);
        if (window is Views.Online.AccountWindow account && account.ReturnFromConversation())
        {
            return;
        }
        window?.Close();
    }
}
