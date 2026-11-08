using Microsoft.EntityFrameworkCore;
using Petty.Server.Application.Features.Delivery;
using Petty.Server.Application.Features.Friends;
using Petty.Server.Domain.Friends;
using Petty.Server.Domain.Letters;

namespace Petty.Server.Infrastructure.Persistence;

public sealed class MailboxRepository(ServerDbContext database) : IMailboxRepository
{
    public async Task<MailboxVisit?> GetNextAsync(Guid userId, CancellationToken cancellationToken)
    {
        IQueryable<Letter> available = GetAvailableLetters(userId);
        IQueryable<Guid> firstSender = GetFirstSender(available);

        return await LoadVisitAsync(available, firstSender, cancellationToken);
    }


    private IQueryable<Letter> GetAvailableLetters(Guid userId)
    {
        return database.Letters
            .AsNoTracking()
            .Where(letter =>
                letter.RecipientId == userId &&
                letter.ReadAtUtc == null &&
                database.Friendships.Any(f =>
                    f.Status == FriendshipStatus.Accepted &&
                    ((f.LowerUserId == userId && f.HigherUserId == letter.SenderId) ||
                     (f.HigherUserId == userId && f.LowerUserId == letter.SenderId))) &&
                !database.UserBlocks.Any(b =>
                    (b.BlockerId == userId && b.BlockedId == letter.SenderId) ||
                    (b.BlockerId == letter.SenderId && b.BlockedId == userId)));
    }


    private static IQueryable<Guid> GetFirstSender(IQueryable<Letter> available)
    {
        return available
            .OrderBy(l => l.SentAtUtc)
            .ThenBy(l => l.Id)
            .Select(l => l.SenderId)
            .Take(1);
    }


    private async Task<MailboxVisit?> LoadVisitAsync(
        IQueryable<Letter> available,
        IQueryable<Guid> firstSender,
        CancellationToken cancellationToken)
    {
        var rows = await (
            from letter in available
            where firstSender.Contains(letter.SenderId)
            join sender in database.Users.AsNoTracking()
                on letter.SenderId equals sender.Id
            orderby letter.SentAtUtc, letter.Id
            select new
            {
                Sender = new FriendDto(sender.Id, sender.UserName!, sender.PetName, sender.PetAssetId),
                Letter = new DeliveryLetter(letter.Id, letter.Body, letter.SentAtUtc)
            }
        )
        .Take(LetterRules.UnreadLimit)
        .ToListAsync(cancellationToken);

        return rows.Count == 0 ?
            null :
            new MailboxVisit(rows[0].Sender, rows.Select(r => r.Letter).ToArray());
    }
}
