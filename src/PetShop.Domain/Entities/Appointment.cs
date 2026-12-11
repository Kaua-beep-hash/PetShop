using PetShop.Domain.Enums;
using PetShop.Domain.Exceptions;

namespace PetShop.Domain.Entities;

public class Appointment : BaseEntity
{
    public Guid PetId { get; set; }
    public Pet? Pet { get; set; }
    public Guid ServiceItemId { get; set; }
    public ServiceItem? ServiceItem { get; set; }
    public DateTime ScheduledAtUtc { get; set; }
    public DateTime EndsAtUtc { get; set; }
    public AppointmentStatus Status { get; set; } = AppointmentStatus.Scheduled;
    public string? Notes { get; set; }

    public void Cancel()
    {
        EnsureScheduled("cancelar");
        Status = AppointmentStatus.Cancelled;
    }

    public void Complete()
    {
        EnsureScheduled("concluir");
        Status = AppointmentStatus.Completed;
    }

    public void EnsureScheduled(string action)
    {
        if (Status != AppointmentStatus.Scheduled)
            throw new BusinessRuleException(
                $"Só é possível {action} agendamentos com status 'Scheduled'. Status atual: '{Status}'.");
    }
}
