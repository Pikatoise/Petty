using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using Petty.App.Desktop;
using Petty.Core.Diagnostics;
using Petty.Core.Domain;

namespace Petty.App.Views;

internal partial class ActionRewardWindow : Window
{
    private static readonly TimeSpan Duration = TimeSpan.FromSeconds(1.7);
    private readonly IAppLog _log;
    private readonly nint _handle;
    private readonly HwndSource _source;
    private TimeSpan _started;

    public ActionRewardWindow(IAppLog log)
    {
        _log = log;
        InitializeComponent();
        Width *= AdaptiveWindowLayout.UiScale;
        Height *= AdaptiveWindowLayout.UiScale;
        _handle = new WindowInteropHelper(this).EnsureHandle();
        _source = HwndSource.FromHwnd(_handle);
        _source.AddHook(HitTest);
        Closed += (_, _) => _source.RemoveHook(HitTest);
        DesktopWindowService.MarkAsToolWindow(_handle, log);
    }

    public void Attach(DesktopLayerMode mode)
    {
        if (mode != DesktopLayerMode.Disabled)
        {
            DesktopWindowService.Attach(_handle, _log, mode);
        }
    }

    public void Start(string caption, TimeSpan now, PetWindow pet, ScreenRect? bounds, string? icon = null, string? amount = null, bool full = false)
    {
        System.Windows.Automation.AutomationProperties.SetName(Bubble, caption);
        ImageSource? image = icon is null ? null : (ImageSource)FindResource(icon);
        FirstIcon.Source = SecondIcon.Source = ThirdIcon.Source = image;
        FirstIcon.Visibility = image is null ? Visibility.Collapsed : Visibility.Visible;
        SecondIcon.Visibility = ThirdIcon.Visibility = full ? Visibility.Visible : Visibility.Collapsed;
        Caption.Visibility = full ? Visibility.Collapsed : Visibility.Visible;
        Caption.Text = amount is null ? caption : "+" + amount;
        _started = now;
        Place(now, pet, bounds);
        Show();
        Place(now, pet, bounds);
        if (pet.Attachment.Mode != DesktopLayerMode.WorkerW)
        {
            DesktopWindowService.PlaceAbove(_handle, pet.Handle);
        }
    }

    public void Place(TimeSpan now, PetWindow pet, ScreenRect? bounds)
    {
        double progress = (now - _started) / Duration;
        if (progress >= 1)
        {
            Hide();
            return;
        }

        Bubble.Opacity = Math.Clamp((1 - progress) * 3, 0, 1);
        (int left, int top, int width, _) = pet.PlacementRect;
        DpiScale dpi = VisualTreeHelper.GetDpi(this);
        int physicalWidth = (int)Math.Round(Width * dpi.DpiScaleX);
        int physicalHeight = (int)Math.Round(Height * dpi.DpiScaleY);
        double x = left + (width - physicalWidth) / 2.0;
        double y = top + width * 0.16 - 25 * dpi.DpiScaleY * progress - physicalHeight;
        if (bounds is { } display)
        {
            x = Math.Clamp(x, display.X, Math.Max(display.X, display.Right - physicalWidth));
            y = Math.Clamp(y, display.Y, Math.Max(display.Y, display.Bottom - physicalHeight));
        }

        DesktopWindowService.PlaceAt(_handle, (int)Math.Round(x), (int)Math.Round(y), physicalWidth, physicalHeight);
    }

    private static nint HitTest(nint hwnd, int message, nint wParam, nint lParam, ref bool handled)
    {
        handled = message is (int)NativeMethods.WmNcHitTest or (int)NativeMethods.WmMouseActivate;
        return message switch
        {
            (int)NativeMethods.WmNcHitTest => NativeMethods.HtTransparent,
            (int)NativeMethods.WmMouseActivate => NativeMethods.MaNoActivate,
            _ => 0,
        };
    }
}
