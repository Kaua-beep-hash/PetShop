using Microsoft.EntityFrameworkCore;
using Npgsql;
using PetShop.Application.Abstractions;
using PetShop.Domain.Entities;
using PetShop.Domain.Enums;
using PetShop.Domain.Exceptions;

namespace PetShop.Infrastructure.Persistence;

public class EfRepository<T>(PetShopDbContext db) : IRepository<T> where T : BaseEntity
{
    protected PetShopDbContext Db => db;

    public virtual async Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await db.Set<T>().FirstOrDefaultAsync(e => e.Id == id, ct);

    public virtual async Task<IReadOnlyList<T>> ListAsync(CancellationToken ct = default) =>
        await db.Set<T>().AsNoTracking().OrderBy(e => e.CreatedAtUtc).ToListAsync(ct);

    public async Task AddAsync(T entity, CancellationToken ct = default) =>
        await db.Set<T>().AddAsync(entity, ct);

    public void Remove(T entity) => db.Set<T>().Remove(entity);

    public async Task SaveChangesAsync(CancellationToken ct = default)
    {
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (Exception ex) when (DatabaseConflict.Describe(ex) is { } message)
        {
            // Traduz erros do PostgreSQL (restrições e concorrência) para uma exceção do domínio (HTTP 409).
            throw new ConflictException(message);
        }
    }
}

public sealed class UserRepository(PetShopDbContext db) : EfRepository<User>(db), IUserRepository
{
    public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default) =>
        Db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

    public Task<bool> AnyAsync(CancellationToken ct = default) => Db.Users.AnyAsync(ct);
}

public sealed class TutorRepository(PetShopDbContext db) : EfRepository<Tutor>(db), ITutorRepository
{
    public Task<bool> HasPetsAsync(Guid tutorId, CancellationToken ct = default) =>
        Db.Pets.AnyAsync(p => p.TutorId == tutorId, ct);
}

public sealed class PetRepository(PetShopDbContext db) : EfRepository<Pet>(db), IPetRepository
{
    public override async Task<Pet?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await Db.Pets.Include(p => p.Tutor).FirstOrDefaultAsync(p => p.Id == id, ct);

    public override async Task<IReadOnlyList<Pet>> ListAsync(CancellationToken ct = default) =>
        await Db.Pets.AsNoTracking().Include(p => p.Tutor).OrderBy(p => p.Name).ToListAsync(ct);
}

public sealed class AppointmentRepository(PetShopDbContext db) : EfRepository<Appointment>(db), IAppointmentRepository
{
    public override async Task<Appointment?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await Db.Appointments.Include(a => a.Pet).Include(a => a.ServiceItem).FirstOrDefaultAsync(a => a.Id == id, ct);

    public override async Task<IReadOnlyList<Appointment>> ListAsync(CancellationToken ct = default) =>
        await Db.Appointments.AsNoTracking().Include(a => a.Pet).Include(a => a.ServiceItem)
            .OrderBy(a => a.ScheduledAtUtc).ToListAsync(ct);

    public Task<bool> HasConflictAsync(Guid petId, DateTime startUtc, DateTime endUtc, Guid? ignoreAppointmentId, CancellationToken ct = default) =>
        Db.Appointments.AnyAsync(a =>
            a.PetId == petId
            && a.Status != AppointmentStatus.Cancelled
            && (ignoreAppointmentId == null || a.Id != ignoreAppointmentId)
            && a.ScheduledAtUtc < endUtc
            && a.EndsAtUtc > startUtc, ct);

    public Task<bool> AnyForPetAsync(Guid petId, CancellationToken ct = default) =>
        Db.Appointments.AnyAsync(a => a.PetId == petId, ct);

    public Task<bool> AnyForServiceAsync(Guid serviceItemId, CancellationToken ct = default) =>
        Db.Appointments.AnyAsync(a => a.ServiceItemId == serviceItemId, ct);
}

/// <summary>Identifica erros do PostgreSQL que significam "outra operação ocupou este dado/horário".</summary>
internal static class DatabaseConflict
{
    public static string? Describe(Exception exception)
    {
        for (var e = exception; e is not null; e = e.InnerException)
        {
            if (e is DbUpdateConcurrencyException)
                return "Outra operação alterou estes dados ao mesmo tempo. Tente novamente.";

            if (e is PostgresException pg)
                return pg.SqlState switch
                {
                    PostgresErrorCodes.ExclusionViolation => "O pet já possui outro agendamento que coincide com este horário.",
                    PostgresErrorCodes.UniqueViolation => "Já existe um registro com estes dados.",
                    PostgresErrorCodes.DeadlockDetected or PostgresErrorCodes.SerializationFailure =>
                        "Outra operação alterou estes dados ao mesmo tempo. Tente novamente.",
                    _ => null
                };
        }

        return null;
    }
}
