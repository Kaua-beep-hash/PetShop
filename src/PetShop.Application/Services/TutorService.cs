using PetShop.Application.Abstractions;
using PetShop.Application.Common;
using PetShop.Application.Dtos;
using PetShop.Domain.Entities;
using PetShop.Domain.Exceptions;

namespace PetShop.Application.Services;

public sealed class TutorService(ITutorRepository tutors)
{
    public async Task<PagedList<TutorResponse>> ListAsync(PageRequest? page = null, CancellationToken ct = default)
    {
        var items = (await tutors.ListAsync(page, ct)).Select(t => t.ToResponse()).ToList();
        var total = page is null ? items.Count : await tutors.CountAsync(ct);
        return new PagedList<TutorResponse>(items, total);
    }

    public async Task<TutorResponse> GetAsync(Guid id, CancellationToken ct = default) =>
        (await FindAsync(id, ct)).ToResponse();

    public async Task<TutorResponse> CreateAsync(TutorRequest request, CancellationToken ct = default)
    {
        var tutor = new Tutor();
        Apply(tutor, request);
        await tutors.AddAsync(tutor, ct);
        await tutors.SaveChangesAsync(ct);
        return tutor.ToResponse();
    }

    public async Task<TutorResponse> UpdateAsync(Guid id, TutorRequest request, CancellationToken ct = default)
    {
        var tutor = await FindAsync(id, ct);
        Apply(tutor, request);
        await tutors.SaveChangesAsync(ct);
        return tutor.ToResponse();
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var tutor = await FindAsync(id, ct);
        if (await tutors.HasPetsAsync(id, ct))
            throw new ConflictException("Não é possível excluir o tutor enquanto houver pets vinculados.");

        tutors.Remove(tutor);
        await tutors.SaveChangesAsync(ct);
    }

    private async Task<Tutor> FindAsync(Guid id, CancellationToken ct) =>
        await tutors.GetByIdAsync(id, ct) ?? throw new NotFoundException("Tutor", id);

    private static void Apply(Tutor tutor, TutorRequest r)
    {
        tutor.Name = r.Name.Trim();
        tutor.Phone = r.Phone.Trim();
        tutor.Email = string.IsNullOrWhiteSpace(r.Email) ? null : r.Email.Trim().ToLowerInvariant();
    }
}
