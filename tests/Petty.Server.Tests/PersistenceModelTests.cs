using Microsoft.EntityFrameworkCore;
using Petty.Server.Infrastructure.Persistence;

namespace Petty.Server.Tests;

public sealed class PersistenceModelTests
{
    [Fact]
    public void ModelMatchesLatestMigration()
    {
        DbContextOptions<ServerDbContext> options = new DbContextOptionsBuilder<ServerDbContext>()
            .UseNpgsql("Host=localhost;Database=petty_test_model;Username=unused;Password=unused")
            .Options;
        using var database = new ServerDbContext(options);

        Assert.False(database.Database.HasPendingModelChanges());
    }
}
