using PetShop.Application.Common;
using PetShop.Domain.Entities;

namespace PetShop.Application.Abstractions;

public interface IRepository<T> where T : BaseEntity
{
    Task<T?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<T>> ListAsync(PageRequest? page = null, CancellationToken ct = default);
    Task<int> CountAsync(CancellationToken ct = default);
    Task AddAsync(T entity, CancellationToken ct = default);
    void Remove(T entity);
    Task SaveChangesAsync(CancellationToken ct = default);
}

public interface IUserRepository : IRepository<User>
{
    Task<User?> GetByEmailAsync(string email, CancellationToken ct = default);
    Task<bool> AnyAsync(CancellationToken ct = default);
}

public interface ITutorRepository : IRepository<Tutor>
{
    Task<bool> HasPetsAsync(Guid tutorId, CancellationToken ct = default);
}

public interface IPetRepository : IRepository<Pet>
{
}

public interface IAppointmentRepository : IRepository<Appointment>
{
    Task<bool> HasConflictAsync(Guid petId, DateTime startUtc, DateTime endUtc, Guid? ignoreAppointmentId, CancellationToken ct = default);
    Task<bool> AnyForPetAsync(Guid petId, CancellationToken ct = default);
    Task<bool> AnyForServiceAsync(Guid serviceItemId, CancellationToken ct = default);
}
