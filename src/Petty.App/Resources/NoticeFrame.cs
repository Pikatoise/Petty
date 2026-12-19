using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace Petty.App.Resources;

internal enum NoticeKind
{
    Error, Warning, Success, Bond, Locked
}

/// <summary>Pixel steps stay square as the message wraps or moves across monitor edges.</summary>
internal sealed class NoticeFrame : Border
{
    private static readonly Brush Ink = new SolidColorBrush(Color.FromRgb(32, 25, 33));
    private static readonly Brush Paper = new SolidColorBrush(Color.FromRgb(255, 253, 247));
    private double _anchor;
    private bool _below;

    public void AimAt(FrameworkElement speaker)
    {
        Point point = PointFromScreen(speaker.PointToScreen(new Point(speaker.ActualWidth / 2, speaker.ActualHeight / 2)));
        _anchor = point.X;
        _below = point.Y < ActualHeight / 2;
        InvalidateVisual();
    }

    protected override void OnRender(DrawingContext dc)
    {
        double w = ActualWidth;
        double h = ActualHeight;
        if (w < 64 || h < 44)
        {
            return;
        }

        void Block(Brush brush, double x, double y, double width, double height) =>
            dc.DrawRectangle(brush, null, new Rect(x, y, width, height));

        if (_below)
        {
            dc.PushTransform(new ScaleTransform(1, -1, 0, h / 2));
        }
        // Two stepped silhouettes give a constant outline independent of text width.
        Block(Ink, 8, 14, w - 16, h - 28);
        Block(Ink, 4, 16, w - 8, h - 32);
        Block(Ink, 2, 18, w - 4, h - 36);
        Block(Ink, 0, 22, w, h - 44);
        Block(Paper, 8, 16, w - 16, h - 32);
        Block(Paper, 4, 18, w - 8, h - 36);
        Block(Paper, 2, 22, w - 4, h - 44);
        double x = Math.Clamp(_anchor, 10, w - 34);
        Block(Ink, x + 5, h - 15, 19, 4);
        Block(Ink, x + 2, h - 11, 16, 3);
        Block(Ink, x + 2, h - 8, 11, 3);
        Block(Ink, x, h - 5, 8, 3);
        Block(Ink, x, h - 2, 4, 2);
        Block(Paper, x + 7, h - 17, 13, 4);
        Block(Paper, x + 5, h - 13, 11, 3);
        Block(Paper, x + 4, h - 10, 7, 3);
        Block(Paper, x + 4, h - 7, 2, 3);
        if (_below)
        {
            dc.Pop();
        }
    }
}
