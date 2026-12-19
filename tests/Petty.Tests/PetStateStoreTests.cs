using Petty.Core.Domain;
using Petty.Core.Persistence;
using Petty.Core.Runtime;

namespace Petty.Tests;

public sealed class PetStateStoreTests : IDisposable
{
    private readonly string _directory;
    private readonly string _path;

    public PetStateStoreTests()
    {
        _directory = Path.Combine(Path.GetTempPath(), "petty-tests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(_directory);
        _path = Path.Combine(_directory, "state.json");
    }

    public void Dispose()
    {
        try
        {
            Directory.Delete(_directory, recursive: true);
        }
        catch (IOException) { }
    }

    private static PetSnapshot Sample(string name = "Muffin", double satiety = 70, double happiness = 60, double food = 40) => new()
    {
        PetName = name,
        Satiety = satiety,
        Happiness = happiness,
        BowlFood = food,
        BowlRelativeX = 0.42,
        BowlBottomOffset = 88,
        DisplayDeviceName = "DISPLAY2",
        CreatedUtc = new DateTimeOffset(2026, 10, 1, 8, 0, 0, TimeSpan.Zero),
        LastUpdatedUtc = new DateTimeOffset(2026, 10, 27, 8, 0, 0, TimeSpan.Zero),
    };

    [Fact]
    public void SaveAndLoadRoundTripsEverything()
    {
        var store = new PetStateStore(_path);

        store.Save(Sample());
        LoadResult result = store.Load();

        Assert.Equal(LoadStatus.Loaded, result.Status);
        PetSnapshot snapshot = Assert.IsType<PetSnapshot>(result.Snapshot);
        Assert.Equal("Muffin", snapshot.PetName);
        Assert.Equal(70, snapshot.Satiety, 3);
        Assert.Equal(60, snapshot.Happiness, 3);
        Assert.Equal(40, snapshot.BowlFood, 3);
        Assert.Equal(0.42, snapshot.BowlRelativeX, 3);
        Assert.Equal(88, snapshot.BowlBottomOffset, 3);
        Assert.Equal("DISPLAY2", snapshot.DisplayDeviceName);
        Assert.Equal(PetSnapshot.CurrentSchemaVersion, snapshot.SchemaVersion);
    }

    [Fact]
    public void FoodPersistsWhenPourIsInterrupted()
    {
        DateTimeOffset now = DateTimeOffset.UtcNow;
        var runtime = Petty.Core.Runtime.PetRuntime.Restore(Sample(food: 10), PetTuning.Default, now);
        var pour = new Petty.Core.Runtime.BowlPresentation();
        Assert.True(pour.TryStart(runtime.Bowl.Food, runtime.Bowl.Capacity));
        runtime.RefillBowl();
        var store = new PetStateStore(_path);
        store.Save(runtime.ToSnapshot());
        pour.Stop();
        Assert.Equal(35, store.Load().Snapshot!.BowlFood);
    }

    [Fact]
    public void LegacyBondKeepsItsPointsAndStartsTrackingOnFirstLoad()
    {
        File.WriteAllText(_path, """
            {
              "schemaVersion": 1,
              "petName": "Muffin",
              "bond": { "points": 7, "careDay": "2026-01-02", "completedCare": 5 }
            }
            """);
        var now = new DateTimeOffset(2026, 10, 27, 9, 0, 0, TimeSpan.Zero);
        var store = new PetStateStore(_path);

        var runtime = PetRuntime.Restore(store.Load().Snapshot!, PetTuning.Default, now);
        Assert.Equal(new PetBond(7, DateOnly.FromDateTime(now.LocalDateTime), false), runtime.Snapshot.Bond);
        store.Save(runtime.ToSnapshot());
        Assert.Equal(PetSnapshot.CurrentSchemaVersion, store.Load().Snapshot!.SchemaVersion);

        runtime = PetRuntime.Restore(store.Load().Snapshot!, PetTuning.Default, now.AddDays(1));
        Assert.Equal(6, runtime.Snapshot.Bond.Points);
        Assert.True(runtime.RequestPet());
        runtime.Update(PetTuning.Default.PetDuration, now.AddDays(1));
        store.Save(runtime.ToSnapshot());

        runtime = PetRuntime.Restore(store.Load().Snapshot!, PetTuning.Default, now.AddDays(1));
        Assert.True(runtime.RequestPet());
        runtime.Update(PetTuning.Default.PetDuration, now.AddDays(1));
        Assert.Equal(7, runtime.Snapshot.Bond.Points);
    }

    [Fact]
    public void SaveLeavesNoTemporaryFile()
    {
        var store = new PetStateStore(_path);
        store.Save(Sample());

        Assert.True(File.Exists(_path));
        Assert.False(File.Exists(_path + PetStateStore.TempSuffix));
    }

    [Fact]
    public void ReplacementRemovesEveryStateCopy()
    {
        var store = new PetStateStore(_path);
        store.Save(Sample("Old"));
        store.Save(Sample("Current"));
        File.WriteAllText(_path + PetStateStore.TempSuffix, "interrupted");
        store.DeleteForReplacement();
        Assert.Equal(LoadStatus.Missing, store.Load().Status);
        Assert.False(File.Exists(_path + PetStateStore.TempSuffix));
        store.Save(Sample("New"));
        Assert.False(File.Exists(store.BackupPath));
    }

    [Fact]
    public void ReplacementRejectsNewerBackup()
    {
        var store = new PetStateStore(_path);
        store.Save(Sample("Current"));
        File.WriteAllText(store.BackupPath, "{\"schemaVersion\":999}");
        Assert.Throws<InvalidOperationException>(store.DeleteForReplacement);
        Assert.True(File.Exists(store.BackupPath));
        Assert.Equal("Current", store.Load().Snapshot!.PetName);
    }

    [Fact]
    public void SecondSaveCreatesBackupAndCorruptPrimaryIsRecovered()
    {
        var store = new PetStateStore(_path);
        store.Save(Sample("First"));
        store.Save(Sample("Second"));
        Assert.True(File.Exists(store.BackupPath));

        File.WriteAllText(_path, "{ not valid json ");

        LoadResult result = store.Load();

        Assert.Equal(LoadStatus.RecoveredFromBackup, result.Status);
        Assert.Equal("First", result.Snapshot!.PetName);
    }

    [Fact]
    public void SavingRecoveredStateKeepsTheValidBackup()
    {
        var store = new PetStateStore(_path);
        store.Save(Sample("Backup"));
        store.Save(Sample("Damaged"));
        byte[] backup = File.ReadAllBytes(store.BackupPath);
        File.WriteAllText(_path, "{ broken");
        PetSnapshot recovered = store.Load().Snapshot!;

        store.Save(recovered);

        Assert.Equal(backup, File.ReadAllBytes(store.BackupPath));
        File.WriteAllText(_path, "broken again");
        Assert.Equal("Backup", store.Load().Snapshot!.PetName);
    }

    [Fact]
    public void MissingFilesReportMissing()
    {
        var store = new PetStateStore(_path);
        LoadResult result = store.Load();

        Assert.Equal(LoadStatus.Missing, result.Status);
        Assert.False(result.HasPet);
    }

    [Fact]
    public void UnrecoverableCorruptionIsReported()
    {
        File.WriteAllText(_path, "garbage");
        File.WriteAllText(_path + PetStateStore.BackupSuffix, "also garbage");

        LoadResult result = new PetStateStore(_path).Load();

        Assert.Equal(LoadStatus.Corrupt, result.Status);
        Assert.False(result.HasPet);
        Assert.False(string.IsNullOrWhiteSpace(result.Message));
    }

    [Fact]
    public void NewerSchemaIsRejected()
    {
        File.WriteAllText(_path, """
            { "schemaVersion": 99, "petName": "Future" }
            """);

        LoadResult result = new PetStateStore(_path).Load();

        Assert.Equal(LoadStatus.UnsupportedVersion, result.Status);
        Assert.False(result.HasPet);
    }

    [Fact]
    public void NewerSchemaIsPreservedEvenWithValidBackupAndChangedFieldTypes()
    {
        var store = new PetStateStore(_path);
        store.Save(Sample("Backup"));
        File.Copy(_path, store.BackupPath);
        const string future = "{ \"schemaVersion\": 99, \"petName\": { } }";
        File.WriteAllText(_path, future);

        Assert.Equal(LoadStatus.UnsupportedVersion, store.Load().Status);
        Assert.Throws<InvalidOperationException>(() => store.Save(Sample()));
        Assert.Equal(future, File.ReadAllText(_path));
        Assert.Equal("Backup", new PetStateStore(store.BackupPath).Load().Snapshot!.PetName);
    }

    [Fact]
    public void UnsupportedBackupIsPreservedWhenPrimaryIsMissing()
    {
        var store = new PetStateStore(_path);
        const string future = "{ \"schemaVersion\": 99 }";
        File.WriteAllText(store.BackupPath, future);

        Assert.Equal(LoadStatus.UnsupportedVersion, store.Load().Status);
        Assert.Throws<InvalidOperationException>(() => store.Save(Sample()));
        Assert.Equal(future, File.ReadAllText(store.BackupPath));
    }

    [Fact]
    public void InvalidValuesAreRepairedOnLoad()
    {
        File.WriteAllText(_path, """
            {
              "schemaVersion": 1,
              "petName": "   ",
              "satiety": 500,
              "happiness": -20,
              "bowlFood": 9999,
              "bowlRelativeX": 5,
              "bowlBottomOffset": -30
            }
            """);

        LoadResult result = new PetStateStore(_path).Load();

        Assert.Equal(LoadStatus.Loaded, result.Status);
        PetSnapshot snapshot = result.Snapshot!;
        Assert.Equal("Kitty", snapshot.PetName);
        Assert.Equal(100, snapshot.Satiety);
        Assert.Equal(0, snapshot.Happiness);
        Assert.Equal(PetTuning.Default.BowlCapacity, snapshot.BowlFood);
        Assert.InRange(snapshot.BowlRelativeX, BowlPlacement.MinRelativeX, BowlPlacement.MaxRelativeX);
        Assert.Equal(0, snapshot.BowlBottomOffset);
    }

    [Fact]
    public void InvalidNameIsReplacedWithTheDefault()
    {
        File.WriteAllText(_path, """
            { "schemaVersion": 1, "petName": "Bad\u0001Name" }
            """);

        LoadResult result = new PetStateStore(_path).Load();

        Assert.Equal(LoadStatus.Loaded, result.Status);
        Assert.Equal(PetNameRules.DefaultName, result.Snapshot!.PetName);
    }

}
