using System.Windows;
using Petty.App.Online;

namespace Petty.App.Views.Online;

public partial class AccountWindow : OnlineWindow
{
    internal void ShowFeedback(string key) => Status(key);
    private readonly bool _configured;
    private Guid? _displayedSession;
    private double _dashboardOffset;
    private bool _notifyAfterLogin;

    private void ToggleReveal(object sender, RoutedEventArgs e)
    {
        bool show = Reveal.IsChecked == true;
        VisiblePassword.Visibility = Slash.Visibility = show ? Visibility.Visible : Visibility.Collapsed;
        PasswordBox.Visibility = show ? Visibility.Collapsed : Visibility.Visible;
        VisiblePassword.Text = show ? PasswordBox.Password : string.Empty;
        Reveal.SetResourceReference(ToolTipProperty, show ? "PocketHide" : "PocketShow");
        Reveal.SetResourceReference(System.Windows.Automation.AutomationProperties.NameProperty, show ? "PocketHide" : "PocketShow");
        if (show)
        {
            VisiblePassword.CaretIndex = VisiblePassword.Text.Length;
            VisiblePassword.Focus();
        }
        else
        {
            PasswordBox.Focus();
        }
    }

    private void OnVisibleChanged(object sender, RoutedEventArgs e)
    {
        if (Reveal?.IsChecked == true && PasswordBox.Password != VisiblePassword.Text)
        {
            PasswordBox.Password = VisiblePassword.Text;
        }
    }

    private void OnPasswordChanged(object sender, RoutedEventArgs e)
    {
        if (Reveal?.IsChecked == true && VisiblePassword.Text != PasswordBox.Password)
        {
            VisiblePassword.Text = PasswordBox.Password;
        }
    }

    private void OnAuthPageChanged(object sender, RoutedEventArgs e)
    {
        if (!IsInitialized)
        {
            return;
        }
        bool registering = RegistrationTab.IsChecked == true;
        ConfirmationPanel.Visibility = registering ? Visibility.Visible : Visibility.Collapsed;
        RegisterButton.Visibility = ConfirmationPanel.Visibility;
        RegisterButton.IsDefault = registering;
        SignInButton.Visibility = registering ? Visibility.Collapsed : Visibility.Visible;
        SignInButton.IsDefault = !registering;
        if (!_configured)
        {
            Status("OnlineNotConfigured");
            return;
        }
        StatusText.Text = string.Empty;
        Reveal.IsChecked = false;
        PasswordBox.Clear();
        ConfirmBox.Clear();
        LoginBox.Focus();
    }

    internal AccountWindow()
    {
        InitializeComponent();
        Deactivated += (_, _) => Reveal.IsChecked = false;
        AdaptiveWindowLayout.Attach(this);
        CredentialsPanel.IsEnabled = SignInButton.IsEnabled = RegisterButton.IsEnabled = false;
        Status("OnlineNotConfigured");
    }

    internal AccountWindow(OnlineCoordinator online)
    {
        _configured = true;
        InitializeComponent();
        Deactivated += (_, _) => Reveal.IsChecked = false;
        ConversationPage.Back += () => ReturnFromConversation();
        InitializeOnline(online, requiresAccount: false);
        DashboardPage.Initialize(online, RunAsync, Lifetime);
        ConversationPage.Initialize(online, RunAsync, Lifetime);
        DashboardPage.OpenConversation += ShowConversation;
        DashboardPage.Logout += OnLogout;
        online.AccountChanged += UpdateAccount;
        online.FriendsChanged += CheckConversation;
        online.Client.SessionChanged += SessionChanged;
        Closed += (_, _) =>
        {
            online.AccountChanged -= UpdateAccount;
            online.FriendsChanged -= CheckConversation;
            online.Client.SessionChanged -= SessionChanged;
            DashboardPage.Dispose();
            ConversationPage.Reset();
            Reveal.IsChecked = false;
            PasswordBox.Clear();
            ConfirmBox.Clear();
        };
        UpdateAccount();

    }

    private void UpdateAccount()
    {
        Guid? session = Online.Client.SessionId;
        if (_displayedSession != session)
        {
            _displayedSession = session;
            ConversationPage.Reset();
            DashboardPage.Reset();
            _dashboardOffset = 0;
            ShowDashboard();
            Reveal.IsChecked = false;
            PasswordBox.Clear();
            ConfirmBox.Clear();
            LoginBox.Clear();
        }
        bool signedIn = session is not null;
        if (signedIn)
        {
            DashboardPage.RefreshSnapshot();
            ShowLoginResult();
        }
        AuthPage.Visibility = signedIn ? Visibility.Collapsed : Visibility.Visible;
        AuthNavigation.Visibility = AuthPage.Visibility;
        if (!signedIn)
        {
            _notifyAfterLogin = false;
            DashboardPage.Visibility = Visibility.Collapsed;
            ConversationPage.Visibility = Visibility.Collapsed;
            OnAuthPageChanged(this, new RoutedEventArgs());
        }
    }

    private void ShowLoginResult()
    {
        if (_notifyAfterLogin && Online.Client.SessionId is { } session && Online.PublishedSessionId == session)
        {
            _notifyAfterLogin = false;
            Status("OnlineDone");
        }
    }

    private void SessionChanged() => Dispatcher.BeginInvoke(() => { if (!IsClosed) { UpdateAccount(); } });

    private void CheckConversation()
    {
        if (ConversationPage.CorrespondentId is { } id && !Online.Friends.Any(friend => friend.UserId == id))
        {
            ConversationPage.Reset();
            ShowDashboard();
        }
    }

    private void ShowDashboard()
    {
        SetResourceReference(TitleProperty, Online.Client.SessionId is null ? "OnlineAccount" : "OnlineAccountAndFriends");
        ConversationPage.Visibility = Visibility.Collapsed;
        DashboardPage.Visibility = Online.Client.SessionId is null ? Visibility.Collapsed : Visibility.Visible;
        Dispatcher.BeginInvoke(System.Windows.Threading.DispatcherPriority.Loaded, () =>
        {
            if (DashboardPage.Visibility == Visibility.Visible)
            {
                DashboardPage.UpdateLayout();
                DashboardPage.ScrollOffset = _dashboardOffset;
            }
        });
        StatusText.Text = string.Empty;
    }

    private async void ShowConversation(Petty.Online.Client.Friend friend)
    {
        SetResourceReference(TitleProperty, "OnlineConversation");
        _dashboardOffset = DashboardPage.ScrollOffset;
        DashboardPage.Visibility = Visibility.Collapsed;
        ConversationPage.Visibility = Visibility.Visible;
        await ConversationPage.OpenAsync(friend);
    }

    internal bool ReturnFromConversation()
    {
        if (ConversationPage.Visibility != Visibility.Visible)
        {
            return false;
        }
        ConversationPage.Reset();
        ShowDashboard();
        return true;
    }

    protected override void OnPreviewKeyDown(System.Windows.Input.KeyEventArgs e)
    {
        if (e.Key == System.Windows.Input.Key.Escape && ReturnFromConversation())
        {
            e.Handled = true;
            return;
        }
        base.OnPreviewKeyDown(e);
    }

    private async void OnLogin(object sender, RoutedEventArgs e)
    {
        string login = LoginBox.Text.Trim();
        string password = PasswordBox.Password;
        Reveal.IsChecked = false;
        PasswordBox.Clear();
        ConfirmBox.Clear();
        if (await RunAsync(() => Online.Client.LoginAsync(login, password, Lifetime)) && !IsClosed)
        {
            _notifyAfterLogin = true;
            UpdateAccount();
        }
    }

    private async void OnRegister(object sender, RoutedEventArgs e)
    {
        string login = LoginBox.Text.Trim();
        string password = PasswordBox.Password;
        string confirmation = ConfirmBox.Password;
        Reveal.IsChecked = false;
        PasswordBox.Clear();
        ConfirmBox.Clear();
        if (login.Length is < 3 or > 32 || login.Any(ch => !char.IsAsciiLetterOrDigit(ch) && ch != '_') ||
            password.Length is < 12 or > 128 || password != confirmation)
        {
            Status("OnlineRegistrationInvalid");
            return;
        }
        if (await RunAsync(() => Online.Client.RegisterAsync(login, password, confirmation, Lifetime)))
        {
            SignInTab.IsChecked = true;
            Status("OnlineRegistered");
        }
    }

    private async void OnLogout(object sender, RoutedEventArgs e)
    {
        bool confirmed = await RunAsync(() => Online.Client.LogoutAsync(Lifetime));
        UpdateAccount();
        if (!confirmed && !IsClosed)
        {
            Status("OnlineLogoutUnconfirmed");
        }
    }

}
