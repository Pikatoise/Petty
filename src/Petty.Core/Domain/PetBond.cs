namespace Petty.Core.Domain;

public readonly record struct PetBond(int Points, DateOnly? TrackingDay, bool CaredToday)
{
    public const int Familiar = 3;
    public const int Greeting = 5;
    public const int Close = 9;

    public PetBond Normalized() => this with { Points = Math.Clamp(Points, 0, Close) };

    public PetBond AdvanceTo(DateOnly day)
    {
        if (TrackingDay is not { } tracked)
        {
            return new(Points, day, false);
        }

        if (day <= tracked)
        {
            return this;
        }

        int missedDays = day.DayNumber - tracked.DayNumber - (CaredToday ? 1 : 0);
        return new(Math.Max(0, Points - missedDays), day, false);
    }

    public PetBond CompleteCare(DateOnly day) =>
        TrackingDay == day && !CaredToday
            ? new(Math.Min(Close, Points + 1), day, true)
            : this;
}
