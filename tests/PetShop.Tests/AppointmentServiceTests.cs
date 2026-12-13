using PetShop.Application.Dtos;
using PetShop.Domain.Enums;
using PetShop.Domain.Exceptions;

namespace PetShop.Tests;

public class AppointmentServiceTests
{
    [Fact]
    public async Task Schedule_ValidSlot_CalculatesEndAndStartsAsScheduled()
    {
        var s = await new Scenario().SeedAsync();
        var start = Scenario.Now.AddDays(1);

        var result = await s.Appointments.ScheduleAsync(s.Slot(start));

        Assert.Equal(AppointmentStatus.Scheduled, result.Status);
        Assert.Equal(start.AddMinutes(60), result.EndsAtUtc);
        Assert.Equal("Thor", result.PetName);
        Assert.Equal("Banho", result.ServiceName);
    }

    [Fact]
    public async Task Schedule_InThePast_ThrowsBusinessRule()
    {
        var s = await new Scenario().SeedAsync();

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddHours(-1))));
    }

    [Fact]
    public async Task Schedule_OverlappingSlotForSamePet_ThrowsConflict()
    {
        var s = await new Scenario().SeedAsync();
        var start = Scenario.Now.AddDays(1);
        await s.Appointments.ScheduleAsync(s.Slot(start));

        await Assert.ThrowsAsync<ConflictException>(() =>
            s.Appointments.ScheduleAsync(s.Slot(start.AddMinutes(30))));
    }

    [Fact]
    public async Task Schedule_BackToBackSlot_IsAllowed()
    {
        var s = await new Scenario().SeedAsync();
        var start = Scenario.Now.AddDays(1);
        await s.Appointments.ScheduleAsync(s.Slot(start));

        var next = await s.Appointments.ScheduleAsync(s.Slot(start.AddMinutes(60)));

        Assert.Equal(AppointmentStatus.Scheduled, next.Status);
    }

    [Fact]
    public async Task Schedule_WithInactiveService_ThrowsBusinessRule()
    {
        var s = await new Scenario().SeedAsync();
        var inactive = await s.Services.CreateAsync(
            new ServiceItemRequest { Name = "Hidratação", Price = 30m, DurationMinutes = 30, Active = false });

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1), inactive.Id)));
    }

    [Fact]
    public async Task Schedule_WithUnknownPet_ThrowsNotFound()
    {
        var s = await new Scenario().SeedAsync();
        var request = new AppointmentRequest { PetId = Guid.NewGuid(), ServiceItemId = s.ServiceId, ScheduledAtUtc = Scenario.Now.AddDays(1) };

        await Assert.ThrowsAsync<NotFoundException>(() => s.Appointments.ScheduleAsync(request));
    }

    [Fact]
    public async Task Cancel_ChangesStatus_AndFreesTheSlot()
    {
        var s = await new Scenario().SeedAsync();
        var start = Scenario.Now.AddDays(1);
        var created = await s.Appointments.ScheduleAsync(s.Slot(start));

        var cancelled = await s.Appointments.CancelAsync(created.Id);
        var rebooked = await s.Appointments.ScheduleAsync(s.Slot(start));   // horário liberado

        Assert.Equal(AppointmentStatus.Cancelled, cancelled.Status);
        Assert.Equal(AppointmentStatus.Scheduled, rebooked.Status);
    }

    [Fact]
    public async Task Cancel_Twice_ThrowsBusinessRule()
    {
        var s = await new Scenario().SeedAsync();
        var created = await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));
        await s.Appointments.CancelAsync(created.Id);

        await Assert.ThrowsAsync<BusinessRuleException>(() => s.Appointments.CancelAsync(created.Id));
    }

    [Fact]
    public async Task Complete_BeforeStart_ThrowsBusinessRule()
    {
        var s = await new Scenario().SeedAsync();
        var created = await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));

        await Assert.ThrowsAsync<BusinessRuleException>(() => s.Appointments.CompleteAsync(created.Id));
    }

    [Fact]
    public async Task Complete_AfterStart_ChangesStatus()
    {
        var s = await new Scenario().SeedAsync();
        var created = await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));
        s.Clock.Advance(TimeSpan.FromDays(1).Add(TimeSpan.FromMinutes(5)));

        var completed = await s.Appointments.CompleteAsync(created.Id);

        Assert.Equal(AppointmentStatus.Completed, completed.Status);
    }

    [Fact]
    public async Task Reschedule_OnlyNotes_WorksEvenAfterTheStartTime()
    {
        var s = await new Scenario().SeedAsync();
        var start = Scenario.Now.AddDays(1);
        var created = await s.Appointments.ScheduleAsync(s.Slot(start));
        s.Clock.Advance(TimeSpan.FromDays(2));   // o horário já passou

        var request = s.Slot(start) with { Notes = "  Cliente pediu perfume  " };
        var updated = await s.Appointments.RescheduleAsync(created.Id, request);

        Assert.Equal("Cliente pediu perfume", updated.Notes);
        Assert.Equal(start, updated.ScheduledAtUtc);
    }

    [Fact]
    public async Task Reschedule_ToThePast_ThrowsBusinessRule()
    {
        var s = await new Scenario().SeedAsync();
        var created = await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            s.Appointments.RescheduleAsync(created.Id, s.Slot(Scenario.Now.AddHours(-2))));
    }

    [Fact]
    public async Task Delete_RemovesAppointment()
    {
        var s = await new Scenario().SeedAsync();
        var created = await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));

        await s.Appointments.DeleteAsync(created.Id);

        await Assert.ThrowsAsync<NotFoundException>(() => s.Appointments.GetAsync(created.Id));
    }

    [Fact]
    public async Task Reschedule_OfCancelledAppointment_ThrowsBusinessRule()
    {
        var s = await new Scenario().SeedAsync();
        var created = await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));
        await s.Appointments.CancelAsync(created.Id);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            s.Appointments.RescheduleAsync(created.Id, s.Slot(Scenario.Now.AddDays(2))));
    }

    [Fact]
    public async Task Reschedule_MovesAppointment_AndIgnoresItself()
    {
        var s = await new Scenario().SeedAsync();
        var start = Scenario.Now.AddDays(1);
        var created = await s.Appointments.ScheduleAsync(s.Slot(start));

        // novo horário sobrepõe o próprio agendamento, o que deve ser permitido
        var moved = await s.Appointments.RescheduleAsync(created.Id, s.Slot(start.AddMinutes(15)));

        Assert.Equal(start.AddMinutes(15), moved.ScheduledAtUtc);
    }
}
