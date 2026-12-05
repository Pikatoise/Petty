using Petty.Core.Behavior;
using Petty.Core.Domain;
using Petty.Core.Runtime;

namespace Petty.Tests;

public class PetRuntimeTests
{
    private static readonly DateTimeOffset Now = new(2026, 10, 27, 9, 0, 0, TimeSpan.Zero);

    private static PetTuning Tuning() => new()
    {
        SatietyDecayPerMinute = 0,
        HappinessDecayPerMinute = 0,
        HungryThreshold = 30,
        TiredThreshold = 20,
        SatietyRecoveryThreshold = 45,
        BowlCapacity = 100,
        BowlFoodPerClick = 25,
        EatFoodPerBite = 5,
        EatSatietyPerBite = 10,
        EatBiteInterval = TimeSpan.FromSeconds(1),
        MaxEatDuration = TimeSpan.FromMinutes(1),
        PlayDuration = TimeSpan.FromSeconds(10),
        PlayHappinessGain = 30,
        PlaySatietyCost = 5,
        WanderMinInterval = TimeSpan.FromHours(1),
        WanderMaxInterval = TimeSpan.FromHours(1),
        AwakeMinDuration = TimeSpan.FromHours(1),
        AwakeMaxDuration = TimeSpan.FromHours(1),
        ExitDuration = TimeSpan.FromSeconds(2),
    };

    private static PetRuntime CreateRuntime(double satiety = 25, double happiness = 50, double bowlFood = 0, PetTuning? tuning = null) =>
        PetRuntime.Restore(
            new PetSnapshot
            {
                PetName = "Muffin",
                Satiety = satiety,
                Happiness = happiness,
                BowlFood = bowlFood,
                CreatedUtc = Now.AddDays(-2),
                LastUpdatedUtc = Now,
            },
            tuning ?? Tuning(),
            Now,
            new Random(1));

    [Fact]
    public void CreateNewUsesCatalogDefaultsAndValidatesName()
    {
        var runtime = PetRuntime.CreateNew("  Biscuit ", Tuning(), Now);

        Assert.Equal("Biscuit", runtime.Snapshot.PetName);
        Assert.Equal(PetCatalog.DefaultBreedId, runtime.Snapshot.BreedId);
        Assert.Equal(PetCatalog.DefaultCoatId, runtime.Snapshot.CoatId);
        Assert.Equal(Needs.Maximum, runtime.Needs.Satiety);
        Assert.Throws<ArgumentException>(() => PetRuntime.CreateNew("   ", Tuning(), Now));
    }

    [Fact]
    public void EatingConsumesBowlAndRaisesSatiety()
    {
        PetRuntime runtime = CreateRuntime(bowlFood: 20);

        runtime.Update(TimeSpan.FromMilliseconds(200), Now);
        Assert.Equal(PetActivity.SeekingFood, runtime.Behavior.State);

        runtime.NotifyArrived();
        Assert.Equal(PetActivity.Eating, runtime.Behavior.State);

        runtime.Update(TimeSpan.FromSeconds(1), Now);
        Assert.Equal(15, runtime.Bowl.Food, 3);
        Assert.Equal(35, runtime.Needs.Satiety, 3);
    }

    [Fact]
    public void EatingStopsWhenBowlIsEmpty()
    {
        PetRuntime runtime = CreateRuntime(bowlFood: 10);
        runtime.Update(TimeSpan.FromMilliseconds(200), Now);
        runtime.NotifyArrived();

        for (int i = 0; i < 10 && runtime.Bowl.HasFood; i++)
        {
            runtime.Update(TimeSpan.FromSeconds(1), Now);
        }

        Assert.Equal(0, runtime.Bowl.Food, 3);
        Assert.Equal(PetActivity.Idle, runtime.Behavior.State);
        Assert.True(runtime.Needs.Satiety > 25);
    }

    [Fact]
    public void PlayingRaisesHappinessOverTime()
    {
        PetRuntime runtime = CreateRuntime(satiety: 80, happiness: 20);

        Assert.True(runtime.RequestPlay());
        runtime.Update(TimeSpan.FromSeconds(5), Now);

        Assert.Equal(35, runtime.Needs.Happiness, 3);
        Assert.Equal(77.5, runtime.Needs.Satiety, 3);
        Assert.Equal(PetActivity.Playing, runtime.Behavior.State);
        runtime.Update(TimeSpan.FromSeconds(6), Now);
        Assert.Equal(PetActivity.Idle, runtime.Behavior.State);
        Assert.Equal(50, runtime.Needs.Happiness, 3);
    }

    [Fact]
    public void RewardsReportActualCappedGainsAfterCompletedActions()
    {
        PetRuntime meal = CreateRuntime(satiety: 25, bowlFood: 2.5);
        PetRuntime play = CreateRuntime(satiety: 80, happiness: 95);
        var rewards = new List<ActionReward>();
        meal.RewardEarned += (_, reward) => rewards.Add(reward);
        play.RewardEarned += (_, reward) => rewards.Add(reward);

        meal.Update(TimeSpan.FromMilliseconds(200), Now);
        meal.NotifyArrived();
        Assert.Empty(rewards);
        meal.Update(TimeSpan.FromSeconds(1), Now);
        Assert.True(play.RequestPlay());
        play.Update(TimeSpan.FromSeconds(10), Now);

        Assert.Equal([new ActionReward(PetActivity.Eating, 5), new ActionReward(PetActivity.Playing, 5)], rewards);
    }

    [Theory]
    [InlineData(false, PetActivity.Idle)]
    [InlineData(true, PetActivity.Sleeping)]
    public void PettingReportsOneCappedRewardAfterCompletion(bool sleeping, PetActivity restoredActivity)
    {
        PetTuning tuning = Tuning();
        PetRuntime runtime = CreateRuntime(satiety: 80, happiness: 95, tuning: tuning);
        if (sleeping)
        {
            runtime.Update(tuning.AwakeMinDuration, Now);
        }

        Assert.Equal(restoredActivity, runtime.Behavior.State);
        var rewards = new List<ActionReward>();
        runtime.RewardEarned += (_, reward) => rewards.Add(reward);

        Assert.True(runtime.RequestPet());
        runtime.Update(TimeSpan.FromSeconds(1), Now);
        Assert.Empty(rewards);
        runtime.Update(tuning.PetDuration - TimeSpan.FromSeconds(1), Now);
        Assert.Equal(restoredActivity, runtime.Behavior.State);
        Assert.Equal(new ActionReward(PetActivity.Petting, 5), Assert.Single(rewards));

        runtime.Update(TimeSpan.FromSeconds(1), Now);
        Assert.Single(rewards);
    }

    [Theory]
    [InlineData(true, 20)]
    [InlineData(false, 100)]
    public void PettingDoesNotReportRewardAfterCancellationOrWithoutGain(bool cancel, double happiness)
    {
        PetTuning tuning = Tuning();
        PetRuntime runtime = CreateRuntime(satiety: 80, happiness: happiness, tuning: tuning);
        var rewards = new List<ActionReward>();
        runtime.RewardEarned += (_, reward) => rewards.Add(reward);

        Assert.True(runtime.RequestPet());
        runtime.Update(TimeSpan.FromSeconds(1), Now);
        if (cancel)
        {
            runtime.Behavior.CancelInteraction();
        }

        runtime.Update(tuning.PetDuration, Now);

        Assert.Equal(PetActivity.Idle, runtime.Behavior.State);
        Assert.Empty(rewards);
    }

    [Fact]
    public void BondPersistsDailyCareAndIgnoresAbandonedPlay()
    {
        PetRuntime runtime = CreateRuntime(satiety: 90);
        Assert.True(runtime.RequestPlay());
        runtime.Behavior.CancelInteraction();
        Assert.Equal(0, runtime.Snapshot.Bond.Points);
        Assert.True(runtime.RequestPlay());
        runtime.Update(TimeSpan.FromSeconds(10), Now);
        Assert.Equal(1, runtime.Snapshot.Bond.Points);

        DateTimeOffset tomorrow = Now.AddDays(1);
        runtime = PetRuntime.Restore(runtime.ToSnapshot(), Tuning(), Now);
        Assert.True(runtime.RequestPlay());
        runtime.Update(TimeSpan.FromSeconds(10), Now);
        Assert.Equal(1, runtime.Snapshot.Bond.Points);
        Assert.True(runtime.RequestPlay());
        runtime.Update(TimeSpan.FromSeconds(10), tomorrow);
        Assert.Equal(2, runtime.Snapshot.Bond.Points);
    }

    [Fact]
    public void FamiliarPetInvitesPlayAndRespectsCooldown()
    {
        PetRuntime old = CreateRuntime(satiety: 90, happiness: 60);
        old.Snapshot.Bond = new(PetBond.Familiar, default, default);
        var runtime = PetRuntime.Restore(old.ToSnapshot(), Tuning(), Now);
        var cues = new List<PetInitiative>();
        runtime.Initiative += (_, cue) => cues.Add(cue);

        runtime.Update(TimeSpan.FromSeconds(45), Now);
        runtime.Update(TimeSpan.FromMinutes(7), Now.AddMinutes(7));
        Assert.Equal([PetInitiative.Play], cues);
        Assert.Equal(PetActivity.Idle, runtime.Behavior.State);
        runtime.Update(TimeSpan.FromMinutes(1), Now.AddMinutes(8));
        Assert.Equal([PetInitiative.Play, PetInitiative.Play], cues);
    }

    [Fact]
    public void RefillBowlAddsAFixedPortionAndRespectsCapacity()
    {
        PetRuntime runtime = CreateRuntime();

        Assert.Equal(25, runtime.RefillBowl());
        Assert.Equal(25, runtime.RefillBowl());
        Assert.Equal(25, runtime.RefillBowl());
        Assert.Equal(25, runtime.RefillBowl());
        Assert.Equal(0, runtime.RefillBowl());
        Assert.Equal(100, runtime.Bowl.Food, 3);
    }

    [Fact]
    public void ExitIsReportedCompleteOnlyAfterAnimationDuration()
    {
        PetRuntime runtime = CreateRuntime();
        Assert.True(runtime.RequestExit());
        Assert.False(runtime.IsExitAnimationComplete);

        runtime.Update(TimeSpan.FromSeconds(2.1), Now);
        Assert.True(runtime.IsExitAnimationComplete);
    }

    [Fact]
    public void SnapshotCarriesLiveValuesAndPlacement()
    {
        PetRuntime runtime = CreateRuntime(bowlFood: 40);
        runtime.Update(TimeSpan.FromMinutes(1), Now);
        runtime.UpdateBowlPlacement(new BowlPlacementState(0.4, 90, "DISPLAY1"));

        PetSnapshot snapshot = runtime.ToSnapshot();

        Assert.Equal(runtime.Needs.Satiety, snapshot.Satiety, 3);
        Assert.Equal(runtime.Needs.Happiness, snapshot.Happiness, 3);
        Assert.Equal(40, snapshot.BowlFood, 3);
        Assert.Equal(0.4, snapshot.BowlRelativeX, 3);
        Assert.Equal(90, snapshot.BowlBottomOffset, 3);
        Assert.Equal("DISPLAY1", snapshot.DisplayDeviceName);
        Assert.Equal(PetSnapshot.CurrentSchemaVersion, snapshot.SchemaVersion);
    }

    [Fact]
    public void OneHourActiveUpdateDecaysNeeds()
    {
        var tuning = new PetTuning { SatietyDecayPerMinute = 1, HappinessDecayPerMinute = 0 };
        PetRuntime runtime = CreateRuntime(satiety: 100, happiness: 100, tuning: tuning);

        runtime.Update(TimeSpan.FromHours(1), Now);

        Assert.Equal(40, runtime.Needs.Satiety, 3);
    }

    [Fact]
    public void UserInteractionLeavesSleepingPetAsleep()
    {
        PetTuning tuning = Tuning();
        PetRuntime runtime = CreateRuntime(satiety: 90, happiness: 90, tuning: tuning);

        for (int i = 0; i < 12; i++)
        {
            runtime.Update(TimeSpan.FromMinutes(5), Now);
        }

        Assert.Equal(PetActivity.Sleeping, runtime.Behavior.State);

        runtime.OnUserInteraction();
        Assert.Equal(PetActivity.Sleeping, runtime.Behavior.State);
    }
}
