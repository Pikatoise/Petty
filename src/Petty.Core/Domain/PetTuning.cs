namespace Petty.Core.Domain;

/// <summary>
/// Every decay rate, threshold and timing used by the pet lives here instead of
/// being scattered through the code as magic numbers. The app may override the
/// defaults from a config file; tests construct instances with explicit values.
/// </summary>
public sealed class PetTuning
{
    // Needs decay.
    public double SatietyDecayPerMinute { get; init; } = 15.0 / 60;
    public double HappinessDecayPerMinute { get; init; } = 12.0 / 60;
    public TimeSpan MaxOfflineSpan { get; init; } = TimeSpan.FromDays(7);

    // Thresholds (0-100).
    public double HungryThreshold { get; init; } = 65.0;
    public double TiredThreshold { get; init; } = 35.0;
    public double SatietyRecoveryThreshold { get; init; } = 75.0;

    // Bowl.
    public double BowlCapacity { get; init; } = 100.0;
    public double BowlFoodPerClick { get; init; } = 25.0;
    public TimeSpan BowlDropDuration { get; init; } = TimeSpan.FromSeconds(0.9);

    // Eating.
    public double EatFoodPerBite { get; init; } = 5.0;
    public double EatSatietyPerBite { get; init; } = 9.0;
    public TimeSpan EatBiteInterval { get; init; } = TimeSpan.FromSeconds(1.2);
    public TimeSpan MaxEatDuration { get; init; } = TimeSpan.FromSeconds(20);

    // Playing.
    public TimeSpan PlayDuration { get; init; } = TimeSpan.FromSeconds(6);
    public double PlayHappinessGain { get; init; } = 25.0;
    public double PlaySatietyCost { get; init; } = 15.0;

    public TimeSpan PetDuration { get; init; } = TimeSpan.FromSeconds(3);
    public double PetHappinessGain { get; init; } = 10.0;
    public double PetSatietyCost { get; init; } = 5.0;

    // Behaviour pacing.
    public TimeSpan EnterDuration { get; init; } = TimeSpan.FromSeconds(3);
    public TimeSpan ExitDuration { get; init; } = TimeSpan.FromSeconds(3);
    public TimeSpan AwakeMinDuration { get; init; } = TimeSpan.FromMinutes(6);
    public TimeSpan AwakeMaxDuration { get; init; } = TimeSpan.FromMinutes(10);
    public TimeSpan SleepMinDuration { get; init; } = TimeSpan.FromMinutes(6);
    public TimeSpan SleepMaxDuration { get; init; } = TimeSpan.FromSeconds(600);

    /// <summary>
    /// Safety caps: a walk normally ends when the pet reaches its target (the view
    /// reports the arrival), these only stop a walk that never arrives.
    /// </summary>
    public TimeSpan WalkDuration { get; init; } = TimeSpan.FromSeconds(60);
    public TimeSpan RunDuration { get; init; } = TimeSpan.FromSeconds(60);
    public TimeSpan WanderMinInterval { get; init; } = TimeSpan.FromSeconds(1);
    public TimeSpan WanderMaxInterval { get; init; } = TimeSpan.FromSeconds(3);
    public TimeSpan SeekTimeout { get; init; } = TimeSpan.FromSeconds(120);
    public double RunChance { get; init; } = 0.65;
    public double SleepChance { get; init; } = 1.0;
    internal static readonly TimeSpan FirstInitiativeDelay = TimeSpan.FromSeconds(45);
    internal static readonly TimeSpan InitiativeCooldown = TimeSpan.FromMinutes(8);
    internal const double PlayInvitationHappiness = 90;

    // Runtime.
    public TimeSpan TickInterval { get; init; } = TimeSpan.FromMilliseconds(200);
    public TimeSpan AutoSaveInterval { get; init; } = TimeSpan.FromMinutes(2);

    public static PetTuning Default { get; } = new();

    /// <summary>Applies values that cannot make the app fail, keeping the rest untouched.</summary>
    public PetTuning Sanitized()
    {
        static double Clamp(double value, double min, double max) =>
            double.IsNaN(value) ? min : Math.Clamp(value, min, max);

        TimeSpan awakeMin = Positive(AwakeMinDuration, Default.AwakeMinDuration);
        TimeSpan awakeMax = Positive(AwakeMaxDuration, Default.AwakeMaxDuration);
        TimeSpan sleepMin = Positive(SleepMinDuration, Default.SleepMinDuration);
        TimeSpan sleepMax = Positive(SleepMaxDuration, TimeSpan.FromSeconds(600));

        return new PetTuning
        {
            SatietyDecayPerMinute = Math.Max(0, SatietyDecayPerMinute),
            HappinessDecayPerMinute = Math.Max(0, HappinessDecayPerMinute),
            MaxOfflineSpan = Positive(MaxOfflineSpan, TimeSpan.FromDays(7)),
            HungryThreshold = Clamp(HungryThreshold, 1, 100),
            TiredThreshold = Clamp(TiredThreshold, 0, 100),
            SatietyRecoveryThreshold = Clamp(SatietyRecoveryThreshold, 1, 100),
            BowlCapacity = Math.Max(1, BowlCapacity),
            BowlFoodPerClick = Math.Max(1, BowlFoodPerClick),
            BowlDropDuration = Positive(BowlDropDuration, Default.BowlDropDuration),
            EatFoodPerBite = Math.Max(0.1, EatFoodPerBite),
            EatSatietyPerBite = Math.Max(0.1, EatSatietyPerBite),
            EatBiteInterval = Positive(EatBiteInterval, TimeSpan.FromSeconds(1)),
            MaxEatDuration = Positive(MaxEatDuration, TimeSpan.FromSeconds(20)),
            PlayDuration = Positive(PlayDuration, TimeSpan.FromSeconds(10)),
            PlayHappinessGain = Math.Max(1, PlayHappinessGain),
            PlaySatietyCost = Math.Max(0, PlaySatietyCost),
            PetDuration = Positive(PetDuration, TimeSpan.FromSeconds(3)),
            PetHappinessGain = Math.Max(0, PetHappinessGain),
            PetSatietyCost = Math.Max(0, PetSatietyCost),
            EnterDuration = Positive(EnterDuration, TimeSpan.FromSeconds(3)),
            ExitDuration = Positive(ExitDuration, TimeSpan.FromSeconds(3)),
            AwakeMinDuration = awakeMin,
            AwakeMaxDuration = awakeMax < awakeMin ? awakeMin : awakeMax,
            SleepMinDuration = sleepMin,
            SleepMaxDuration = sleepMax < sleepMin ? sleepMin : sleepMax,
            WalkDuration = Positive(WalkDuration, TimeSpan.FromSeconds(60)),
            RunDuration = Positive(RunDuration, TimeSpan.FromSeconds(60)),
            WanderMinInterval = Positive(WanderMinInterval, TimeSpan.FromSeconds(3)),
            WanderMaxInterval = Positive(WanderMaxInterval, TimeSpan.FromSeconds(10)),
            SeekTimeout = Positive(SeekTimeout, TimeSpan.FromSeconds(120)),
            RunChance = Clamp(RunChance, 0, 1),
            SleepChance = Clamp(SleepChance, 0, 1),
            TickInterval = Positive(TickInterval, TimeSpan.FromMilliseconds(200)),
            AutoSaveInterval = Positive(AutoSaveInterval, TimeSpan.FromMinutes(2)),
        };
    }

    private static TimeSpan Positive(TimeSpan value, TimeSpan fallback) => value > TimeSpan.Zero ? value : fallback;
}
