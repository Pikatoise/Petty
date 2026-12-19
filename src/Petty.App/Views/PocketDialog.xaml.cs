using System.Windows;

namespace Petty.App.Views;

public partial class PocketDialog : Window
{
    internal PocketDialog(string message, string title, bool confirm)
    {
        InitializeComponent();
        Title = title;
        Message.Text = message;
        if (confirm)
        {
            Accept.Visibility = Visibility.Visible;
            Dismiss.SetResourceReference(System.Windows.Controls.ContentControl.ContentProperty, "PocketNo");
        }
        AdaptiveWindowLayout.Attach(this);
        Loaded += (_, _) => Dismiss.Focus();
    }

    internal static MessageBoxResult ShowMessage(string message, string title, bool confirm = false)
    {
        var dialog = new PocketDialog(message, title, confirm);
        bool accepted = dialog.ShowDialog() == true;
        return !confirm ? MessageBoxResult.OK : accepted ? MessageBoxResult.Yes : MessageBoxResult.No;
    }

    private void OnAccept(object sender, RoutedEventArgs e) => DialogResult = true;
    private void OnDismiss(object sender, RoutedEventArgs e) => DialogResult = false;
}
