namespace Petty.Core.Domain;

[Flags]
public enum CareActivity
{
    None = 0,
    Meal = 1,
    Play = 2,
    Petting = 4,
}

public readonly record struct PetBond(int Points, DateOnly CareDay, CareActivity CompletedCare)
{
    public const int Familiar = 3;
    public const int Close = 9;

    public PetBond Normalized() => new(Math.Clamp(Points, 0, Close), CareDay,
        CompletedCare & (CareActivity.Meal | CareActivity.Play | CareActivity.Petting));

    public PetBond CompleteCare(DateTimeOffset now, CareActivity care)
    {
        var day = DateOnly.FromDateTime(now.UtcDateTime);
        if (day < CareDay || Points >= Close)
        {
            return this;
        }

        CareActivity completed = day == CareDay ? CompletedCare : CareActivity.None;
        return (completed & care) == 0
            ? new(Points + 1, day, completed | care)
            : this;
    }
}
