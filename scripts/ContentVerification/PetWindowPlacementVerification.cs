using System.Windows;
using System.Windows.Interop;
using Petty.App.Delivery;
using Petty.App.Desktop;
using Petty.App.Sprites;
using Petty.App.Views;
using Petty.Core.Diagnostics;
using Petty.Core.Domain;

internal static partial class Program
{
    private static void CheckReactionStrings(ResourceDictionary strings, bool russian)
    {
        foreach ((string key, string english, string russianText) in new[]
        {
            ("RewardSatiety", "Satiety +{0}", "Сытость +{0}"),
            ("RewardHappiness", "Happiness +{0}", "Счастье +{0}"),
            ("InitiativeFood", "Food, please!", "Хочу есть!"),
            ("InitiativePlay", "Want to play?", "Поиграем?"),
            ("InitiativeGreeting", "Good to see you!", "Рад тебя видеть!"),
            ("InitiativeCheckIn", "Anyone here?", "Есть кто-нибудь?"),
        })
        {
            Require(strings[key] as string == (russian ? russianText : english), $"Invalid reaction text for {key} in {strings.Source}.");
        }
    }

    private static void CheckPetWindowPlacement(string output)
    {
        var log = new PlacementVerificationLog();
        SpriteSheet sheet = PostmanCoordinator.LoadMailSheet(null);
        var window = new PetWindow(sheet, log);
        nint handle = new WindowInteropHelper(window).EnsureHandle();
        HwndSource source = HwndSource.FromHwnd(handle)!;
        int nativePlacements = 0;
        nint CountPlacement(nint hwnd, int message, nint wParam, nint lParam, ref bool handled)
        {
            if (message == 0x0046) // WM_WINDOWPOSCHANGING counts actual native placement attempts.
            {
                nativePlacements++;
            }
            return nint.Zero;
        }
        source.AddHook(CountPlacement);
        try
        {
            window.MoveTo(100, 1000);
            int placed = nativePlacements;
            Require(placed > 0, "Placement verification did not observe its hidden HWND.");
            for (int i = 0; i < 1000; i++)
            {
                window.MoveTo(100.1, 1000.1);
            }
            Require(nativePlacements == placed, "Unchanged rounded pet geometry still invokes native placement.");

            window.SetFacing(true);
            window.ShowFrame(sheet.GetClip("mail-idle")[1]);
            window.MoveTo(100.1, 1000.1);
            Require(nativePlacements == placed, "Facing or frame updates invalidated unchanged geometry.");

            window.MoveTo(101, 1000);
            Require(nativePlacements > placed && window.PlacementRect.Left == 101, "Walking lost physical pixel movement.");
            placed = nativePlacements;
            int oldTop = window.PlacementRect.Top;
            window.MoveTo(101, 999);
            Require(nativePlacements > placed && window.PlacementRect.Top == oldTop - 1, "Floor easing lost physical pixel movement.");

            window.SetSpriteScale(4);
            placed = nativePlacements;
            window.MoveTo(101, 999);
            Require(nativePlacements > placed && window.PlacementRect.Width == 256, "Sprite scaling did not replace its native geometry.");
            window.AttachToDesktop(DesktopLayerMode.Disabled, log);
            placed = nativePlacements;
            window.MoveTo(101, 999);
            Require(nativePlacements > placed, "Desktop reattachment did not force placement.");

            Require(DesktopWindowService.PlaceAt(handle, 400, 500, 256, 256), "External-move verification failed.");
            window.MoveTo(101, 999);
            Require(window.PlacementRect.Left == 101, "An external native move was not repaired.");

            CheckReactionAndBowlLayer(window, log, output);
        }
        finally
        {
            source.RemoveHook(CountPlacement);
            window.Close();
        }
    }

    private static void CheckReactionAndBowlLayer(PetWindow pet, IAppLog log, string output)
    {
        var bowl = new PropWindow(PropImage.Load(System.IO.Path.Combine(EmbeddedContent.Sprites, "bowl-empty.png")), true, log);
        var reaction = new ActionRewardWindow(log);
        try
        {
            const int left = -10000;
            pet.SetSpriteScale(1);
            pet.MoveTo(left, -9700);
            pet.Show();
            bowl.Show();
            nint bowlHandle = bowl.Handle;
            DesktopWindowService.PlaceAbove(bowlHandle, pet.Handle);
            Require(IsAbove(bowlHandle, pet.Handle),
                "The bowl was not placed in front of the pet.");
            DesktopWindowService.PlaceBehind(bowlHandle, pet.Handle);
            Require(IsAbove(pet.Handle, bowlHandle),
                "The eating pet did not cover the bowl.");

            var bounds = new ScreenRect(left, -10000, 1280, 720);
            reaction.Start("Satiety +5", TimeSpan.Zero, pet, bounds, "RewardFood", "5", true);
            Require(reaction.ThirdIcon.IsVisible && !reaction.Caption.IsVisible, "Full needs must display three icons.");
            Render(reaction, System.IO.Path.Combine(output, "reward-full.png"));
            reaction.Start("Happiness +5", TimeSpan.Zero, pet, bounds, "RewardHeart", "5");
            Require(!reaction.SecondIcon.IsVisible && reaction.Caption.Text == "+5", "A partial reward must show the gain.");
            Render(reaction, System.IO.Path.Combine(output, "reward-gain.png"));
            nint handle = new WindowInteropHelper(reaction).Handle;
            Require(reaction.IsVisible && DesktopWindowService.GetScreenRect(handle).Left == left,
                "The reward was cut off at the left edge.");
            reaction.Place(TimeSpan.FromSeconds(2), pet, bounds);
            Require(!reaction.IsVisible, "The reward remained visible after its lifetime.");
        }
        finally
        {
            reaction.Close();
            bowl.Close();
        }
    }

    private static bool IsAbove(nint upper, nint lower)
    {
        for (nint handle = NativeMethods.GetWindow(upper, NativeMethods.GwHwndNext);
             handle != 0;
             handle = NativeMethods.GetWindow(handle, NativeMethods.GwHwndNext))
        {
            if (handle == lower)
            {
                return true;
            }
        }

        return false;
    }

    private sealed class PlacementVerificationLog : IAppLog
    {
        public void Info(string message)
        {
        }
        public void Warn(string message)
        {
        }
        public void Error(string message, Exception? exception = null)
        {
        }
    }
}
