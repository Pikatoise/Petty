using System.Windows;
using System.Windows.Controls;
using Petty.App.Online;
using Petty.Online.Client;

namespace Petty.App.Views.Online;

public partial class IncomingLettersWindow : OnlineWindow
{
    private readonly IncomingVisit _visit;
    private readonly Dictionary<Guid, TextBlock> _states = [];
    internal event Action? AllRead;

    internal IncomingLettersWindow(OnlineCoordinator online, IncomingVisit visit)
    {
        InitializeComponent();
        InitializeOnline(online);
        _visit = visit;
        Closed += (_, _) =>
        {
            if (_visit.Complete)
            {
                AllRead?.Invoke();
            }
        };
        SenderText.Text = visit.Snapshot.Sender.Login;
        Visitor.Source = Delivery.PostmanCoordinator.LoadMailSheet(visit.Snapshot.Sender.PetAssetId).GetClip("mail-idle")[0].Image;
        Count.Text = string.Format(Localization.Text("PocketCount"), visit.Snapshot.Letters.Count);
        ReadAllButton.IsEnabled = !visit.Complete;
        foreach (DeliveryLetter letter in visit.Snapshot.Letters.OrderBy(letter => letter.SentAtUtc).ThenBy(letter => letter.Id))
        {
            var state = new TextBlock();
            state.SetResourceReference(TextBlock.TextProperty, visit.IsRead(letter.Id) ? "OnlineRead" : "OnlineUnread");
            _states.Add(letter.Id, state);
            var row = new StackPanel();
            var header = new DockPanel { VerticalAlignment = VerticalAlignment.Center };

            state.FontSize = 14;
            state.Margin = new Thickness(4, 0, 6, 0);
            DockPanel.SetDock(state, Dock.Right);
            header.Children.Add(state);
            header.Children.Add(new TextBlock { Text = letter.SentAtUtc.ToLocalTime().ToString("g"), FontFamily = new System.Windows.Media.FontFamily("Segoe UI"), FontSize = 14, TextWrapping = TextWrapping.Wrap });
            row.Children.Add(new TextBlock { Text = letter.Body, FontFamily = new System.Windows.Media.FontFamily("Segoe UI"), FontSize = 15, Margin = new Thickness(0, 8, 0, 0) });
            var expander = new Expander { Header = header, Content = row, Style = (Style)FindResource("OnlineSection") };
            expander.Expanded += async (_, _) => await AcknowledgeAsync([letter.Id]);
            LettersPanel.Children.Add(new Border { Child = expander, Style = (Style)FindResource("OnlineCard") });
        }
    }

    private async void OnReadAll(object sender, RoutedEventArgs e) => await AcknowledgeAsync(_visit.UnreadIds);

    private async Task AcknowledgeAsync(Guid[] ids)
    {
        await RunAsync(async () =>
        {
            await _visit.ReadAsync(Online.Client, ids, Lifetime);
            ReadAllButton.IsEnabled = !_visit.Complete;
            foreach (KeyValuePair<Guid, TextBlock> pair in _states)
            {
                pair.Value.SetResourceReference(TextBlock.TextProperty, _visit.IsRead(pair.Key) ? "OnlineRead" : "OnlineUnread");
            }
        });
    }
}
