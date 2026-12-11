using PetShop.Application.Dtos;
using PetShop.Domain.Enums;
using PetShop.Domain.Exceptions;

namespace PetShop.Tests;

public class CrudServiceTests
{
    [Fact]
    public async Task Tutor_CreateReadUpdateDelete_WorksEndToEnd()
    {
        var s = new Scenario();

        var created = await s.Tutors.CreateAsync(new TutorRequest { Name = "  João  ", Phone = "61988887777", Email = "JOAO@MAIL.COM" });
        Assert.Equal("João", created.Name);
        Assert.Equal("joao@mail.com", created.Email);

        var updated = await s.Tutors.UpdateAsync(created.Id, new TutorRequest { Name = "João Silva", Phone = "61988887777" });
        Assert.Equal("João Silva", (await s.Tutors.GetAsync(created.Id)).Name);
        Assert.Null(updated.Email);

        await s.Tutors.DeleteAsync(created.Id);
        await Assert.ThrowsAsync<NotFoundException>(() => s.Tutors.GetAsync(created.Id));
    }

    [Fact]
    public async Task Tutor_Delete_WithPets_ThrowsConflict()
    {
        var s = await new Scenario().SeedAsync();

        await Assert.ThrowsAsync<ConflictException>(() => s.Tutors.DeleteAsync(s.TutorId));
    }

    [Fact]
    public async Task Pet_Create_WithUnknownTutor_ThrowsNotFound()
    {
        var s = new Scenario();

        await Assert.ThrowsAsync<NotFoundException>(() =>
            s.Pets.CreateAsync(new PetRequest { Name = "Rex", Species = PetSpecies.Dog, TutorId = Guid.NewGuid() }));
    }

    [Fact]
    public async Task Pet_Create_WithFutureBirthDate_ThrowsBusinessRule()
    {
        var s = await new Scenario().SeedAsync();

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            s.Pets.CreateAsync(new PetRequest
            {
                Name = "Futuro", Species = PetSpecies.Cat, TutorId = s.TutorId,
                BirthDate = DateOnly.FromDateTime(Scenario.Now.AddDays(10))
            }));
    }

    [Fact]
    public async Task Pet_Delete_WithAppointments_ThrowsConflict()
    {
        var s = await new Scenario().SeedAsync();
        await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));

        await Assert.ThrowsAsync<ConflictException>(() => s.Pets.DeleteAsync(s.PetId));
    }

    [Fact]
    public async Task ServiceItem_Delete_WithAppointments_ThrowsConflict()
    {
        var s = await new Scenario().SeedAsync();
        await s.Appointments.ScheduleAsync(s.Slot(Scenario.Now.AddDays(1)));

        await Assert.ThrowsAsync<ConflictException>(() => s.Services.DeleteAsync(s.ServiceId));
    }
}
