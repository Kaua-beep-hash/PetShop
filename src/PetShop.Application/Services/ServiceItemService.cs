using PetShop.Application.Abstractions;
using PetShop.Application.Common;
using PetShop.Application.Dtos;
using PetShop.Domain.Entities;
using PetShop.Domain.Exceptions;

namespace PetShop.Application.Services;

public sealed class ServiceItemService(IRepository<ServiceItem> services, IAppointmentRepository appointments)
{
    public async Task<PagedList<ServiceItemResponse>> ListAsync(PageRequest? page = null, CancellationToken ct = default)
    {
        var items = (await services.ListAsync(page, ct)).Select(s => s.ToResponse()).ToList();
        var total = page is null ? items.Count : await services.CountAsync(ct);
        return new PagedList<ServiceItemResponse>(items, total);
    }

    public async Task<ServiceItemResponse> GetAsync(Guid id, CancellationToken ct = default) =>
        (await FindAsync(id, ct)).ToResponse();

    public async Task<ServiceItemResponse> CreateAsync(ServiceItemRequest request, CancellationToken ct = default)
    {
        var item = new ServiceItem();
        Apply(item, request);
        await services.AddAsync(item, ct);
        await services.SaveChangesAsync(ct);
        return item.ToResponse();
    }

    public async Task<ServiceItemResponse> UpdateAsync(Guid id, ServiceItemRequest request, CancellationToken ct = default)
    {
        var item = await FindAsync(id, ct);
        Apply(item, request);
        await services.SaveChangesAsync(ct);
        return item.ToResponse();
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var item = await FindAsync(id, ct);
        if (await appointments.AnyForServiceAsync(id, ct))
            throw new ConflictException("Não é possível excluir o serviço: existem agendamentos vinculados. Desative-o em vez de excluir.");

        services.Remove(item);
        await services.SaveChangesAsync(ct);
    }

    private async Task<ServiceItem> FindAsync(Guid id, CancellationToken ct) =>
        await services.GetByIdAsync(id, ct) ?? throw new NotFoundException("Serviço", id);

    private static void Apply(ServiceItem item, ServiceItemRequest r)
    {
        item.Name = r.Name.Trim();
        item.Description = string.IsNullOrWhiteSpace(r.Description) ? null : r.Description.Trim();
        item.Price = r.Price;
        item.DurationMinutes = r.DurationMinutes;
        item.Active = r.Active;
    }
}
