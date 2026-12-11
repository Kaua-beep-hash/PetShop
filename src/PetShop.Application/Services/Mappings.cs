using PetShop.Application.Dtos;
using PetShop.Domain.Entities;

namespace PetShop.Application.Services;

internal static class Mappings
{
    public static TutorResponse ToResponse(this Tutor t) => new(t.Id, t.Name, t.Phone, t.Email, t.CreatedAtUtc);

    public static PetResponse ToResponse(this Pet p) =>
        new(p.Id, p.Name, p.Species, p.Breed, p.BirthDate, p.TutorId, p.Tutor?.Name);

    public static ServiceItemResponse ToResponse(this ServiceItem s) =>
        new(s.Id, s.Name, s.Description, s.Price, s.DurationMinutes, s.Active);

    public static AppointmentResponse ToResponse(this Appointment a) =>
        new(a.Id, a.PetId, a.Pet?.Name ?? string.Empty, a.ServiceItemId, a.ServiceItem?.Name ?? string.Empty,
            a.ScheduledAtUtc, a.EndsAtUtc, a.Status, a.Notes);
}
