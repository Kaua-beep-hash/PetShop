using PetShop.Application.Abstractions;
using PetShop.Application.Common;
using PetShop.Application.Dtos;
using PetShop.Domain.Entities;
using PetShop.Domain.Exceptions;

namespace PetShop.Application.Services;

public sealed class PetService(
    IPetRepository pets,
    ITutorRepository tutors,
    IAppointmentRepository appointments,
    TimeProvider clock)
{
    public async Task<PagedList<PetResponse>> ListAsync(PageRequest? page = null, CancellationToken ct = default)
    {
        var items = (await pets.ListAsync(page, ct)).Select(p => p.ToResponse()).ToList();
        var total = page is null ? items.Count : await pets.CountAsync(ct);
        return new PagedList<PetResponse>(items, total);
    }

    public async Task<PetResponse> GetAsync(Guid id, CancellationToken ct = default) =>
        (await FindAsync(id, ct)).ToResponse();

    public async Task<PetResponse> CreateAsync(PetRequest request, CancellationToken ct = default)
    {
        var tutor = await GetTutorAsync(request.TutorId, ct);
        ValidateBirthDate(request);

        var pet = new Pet();
        Apply(pet, request);
        pet.Tutor = tutor;

        await pets.AddAsync(pet, ct);
        await pets.SaveChangesAsync(ct);
        return pet.ToResponse();
    }

    public async Task<PetResponse> UpdateAsync(Guid id, PetRequest request, CancellationToken ct = default)
    {
        var pet = await FindAsync(id, ct);
        var tutor = await GetTutorAsync(request.TutorId, ct);
        ValidateBirthDate(request);

        Apply(pet, request);
        pet.Tutor = tutor;
        await pets.SaveChangesAsync(ct);
        return pet.ToResponse();
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var pet = await FindAsync(id, ct);
        if (await appointments.AnyForPetAsync(id, ct))
            throw new ConflictException("Não é possível excluir o pet: existem agendamentos vinculados a ele.");

        pets.Remove(pet);
        await pets.SaveChangesAsync(ct);
    }

    private async Task<Pet> FindAsync(Guid id, CancellationToken ct) =>
        await pets.GetByIdAsync(id, ct) ?? throw new NotFoundException("Pet", id);

    private async Task<Tutor> GetTutorAsync(Guid tutorId, CancellationToken ct) =>
        await tutors.GetByIdAsync(tutorId, ct) ?? throw new NotFoundException("Tutor", tutorId);

    private void ValidateBirthDate(PetRequest request)
    {
        var today = DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        if (request.BirthDate is { } birth && birth > today)
            throw new BusinessRuleException("A data de nascimento do pet não pode estar no futuro.");
    }

    private static void Apply(Pet pet, PetRequest r)
    {
        pet.Name = r.Name.Trim();
        pet.Species = r.Species;
        pet.Breed = string.IsNullOrWhiteSpace(r.Breed) ? null : r.Breed.Trim();
        pet.BirthDate = r.BirthDate;
        pet.TutorId = r.TutorId;
    }
}
