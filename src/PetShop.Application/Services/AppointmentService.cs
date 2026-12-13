using PetShop.Application.Abstractions;
using PetShop.Application.Common;
using PetShop.Application.Dtos;
using PetShop.Domain.Entities;
using PetShop.Domain.Exceptions;

namespace PetShop.Application.Services;

public sealed class AppointmentService(
    IAppointmentRepository appointments,
    IPetRepository pets,
    IRepository<ServiceItem> services,
    TimeProvider clock)
{
    public async Task<PagedList<AppointmentResponse>> ListAsync(PageRequest? page = null, CancellationToken ct = default)
    {
        var items = (await appointments.ListAsync(page, ct)).Select(a => a.ToResponse()).ToList();
        var total = page is null ? items.Count : await appointments.CountAsync(ct);
        return new PagedList<AppointmentResponse>(items, total);
    }

    public async Task<AppointmentResponse> GetAsync(Guid id, CancellationToken ct = default) =>
        (await FindAsync(id, ct)).ToResponse();

    public async Task<AppointmentResponse> ScheduleAsync(AppointmentRequest request, CancellationToken ct = default)
    {
        var pet = await GetPetAsync(request.PetId, ct);
        var service = await GetActiveServiceAsync(request.ServiceItemId, ct);
        var start = request.ScheduledAtUtc.ToUtc();
        var end = await ValidateSlotAsync(pet.Id, service, start, ignoreId: null, ct);

        var appointment = new Appointment
        {
            PetId = pet.Id,
            Pet = pet,
            ServiceItemId = service.Id,
            ServiceItem = service,
            ScheduledAtUtc = start,
            EndsAtUtc = end,
            Notes = request.Notes?.Trim()
        };

        await appointments.AddAsync(appointment, ct);
        await appointments.SaveChangesAsync(ct);
        return appointment.ToResponse();
    }

    public async Task<AppointmentResponse> RescheduleAsync(Guid id, AppointmentRequest request, CancellationToken ct = default)
    {
        var appointment = await FindAsync(id, ct);
        appointment.EnsureScheduled("alterar");

        var start = request.ScheduledAtUtc.ToUtc();

        // Só as observações mudaram: não revalida data futura nem conflito, para que dê
        // para corrigir a anotação de um atendimento que já passou do horário.
        if (request.PetId == appointment.PetId
            && request.ServiceItemId == appointment.ServiceItemId
            && start == appointment.ScheduledAtUtc)
        {
            appointment.Notes = request.Notes?.Trim();
            await appointments.SaveChangesAsync(ct);
            return appointment.ToResponse();
        }

        var pet = await GetPetAsync(request.PetId, ct);
        var service = await GetActiveServiceAsync(request.ServiceItemId, ct);
        var end = await ValidateSlotAsync(pet.Id, service, start, ignoreId: id, ct);

        appointment.PetId = pet.Id;
        appointment.Pet = pet;
        appointment.ServiceItemId = service.Id;
        appointment.ServiceItem = service;
        appointment.ScheduledAtUtc = start;
        appointment.EndsAtUtc = end;
        appointment.Notes = request.Notes?.Trim();

        await appointments.SaveChangesAsync(ct);
        return appointment.ToResponse();
    }

    public async Task<AppointmentResponse> CancelAsync(Guid id, CancellationToken ct = default)
    {
        var appointment = await FindAsync(id, ct);
        appointment.Cancel();
        await appointments.SaveChangesAsync(ct);
        return appointment.ToResponse();
    }

    public async Task<AppointmentResponse> CompleteAsync(Guid id, CancellationToken ct = default)
    {
        var appointment = await FindAsync(id, ct);
        if (appointment.ScheduledAtUtc > clock.GetUtcNow().UtcDateTime)
            throw new BusinessRuleException("Só é possível concluir um atendimento cujo horário já começou.");

        appointment.Complete();
        await appointments.SaveChangesAsync(ct);
        return appointment.ToResponse();
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var appointment = await FindAsync(id, ct);
        appointments.Remove(appointment);
        await appointments.SaveChangesAsync(ct);
    }

    private async Task<DateTime> ValidateSlotAsync(Guid petId, ServiceItem service, DateTime startUtc, Guid? ignoreId, CancellationToken ct)
    {
        if (startUtc <= clock.GetUtcNow().UtcDateTime)
            throw new BusinessRuleException("O agendamento deve ser feito para uma data/hora futura.");

        var endUtc = startUtc.AddMinutes(service.DurationMinutes);
        if (await appointments.HasConflictAsync(petId, startUtc, endUtc, ignoreId, ct))
            throw new ConflictException("O pet já possui outro agendamento que coincide com este horário.");

        return endUtc;
    }

    private async Task<Appointment> FindAsync(Guid id, CancellationToken ct) =>
        await appointments.GetByIdAsync(id, ct) ?? throw new NotFoundException("Agendamento", id);

    private async Task<Pet> GetPetAsync(Guid id, CancellationToken ct) =>
        await pets.GetByIdAsync(id, ct) ?? throw new NotFoundException("Pet", id);

    private async Task<ServiceItem> GetActiveServiceAsync(Guid id, CancellationToken ct)
    {
        var service = await services.GetByIdAsync(id, ct) ?? throw new NotFoundException("Serviço", id);
        if (!service.Active)
            throw new BusinessRuleException("Este serviço está inativo e não pode ser agendado.");
        return service;
    }
}
