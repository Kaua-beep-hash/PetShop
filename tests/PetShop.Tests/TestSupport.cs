using Microsoft.EntityFrameworkCore;
using PetShop.Application.Abstractions;
using PetShop.Application.Dtos;
using PetShop.Application.Services;
using PetShop.Domain.Entities;
using PetShop.Domain.Enums;
using PetShop.Infrastructure.Persistence;

namespace PetShop.Tests;

internal static class TestDb
{
    public static PetShopDbContext Create() =>
        new(new DbContextOptionsBuilder<PetShopDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options);
}

internal sealed class FakeClock(DateTimeOffset now) : TimeProvider
{
    private DateTimeOffset _now = now;

    public override DateTimeOffset GetUtcNow() => _now;

    public void Advance(TimeSpan time) => _now += time;
}

internal sealed class FakeTokenService : ITokenService
{
    public TokenResult Generate(User user) => new("fake-token", DateTime.UtcNow.AddHours(1));
}

/// <summary>Monta serviços reais sobre um banco em memória e já cria tutor, pet e serviço de exemplo.</summary>
internal sealed class Scenario
{
    public static readonly DateTime Now = new(2026, 12, 1, 12, 0, 0, DateTimeKind.Utc);

    public PetShopDbContext Db { get; } = TestDb.Create();
    public FakeClock Clock { get; } = new(new DateTimeOffset(Now));
    public TutorService Tutors { get; }
    public PetService Pets { get; }
    public ServiceItemService Services { get; }
    public AppointmentService Appointments { get; }

    public Guid TutorId { get; private set; }
    public Guid PetId { get; private set; }
    public Guid ServiceId { get; private set; }   // 60 minutos

    public Scenario()
    {
        var tutorRepo = new TutorRepository(Db);
        var petRepo = new PetRepository(Db);
        var serviceRepo = new EfRepository<ServiceItem>(Db);
        var apptRepo = new AppointmentRepository(Db);

        Tutors = new TutorService(tutorRepo);
        Pets = new PetService(petRepo, tutorRepo, apptRepo, Clock);
        Services = new ServiceItemService(serviceRepo, apptRepo);
        Appointments = new AppointmentService(apptRepo, petRepo, serviceRepo, Clock);
    }

    public async Task<Scenario> SeedAsync()
    {
        TutorId = (await Tutors.CreateAsync(new TutorRequest { Name = "Maria Souza", Phone = "61999990000" })).Id;
        PetId = (await Pets.CreateAsync(new PetRequest { Name = "Thor", Species = PetSpecies.Dog, TutorId = TutorId })).Id;
        ServiceId = (await Services.CreateAsync(new ServiceItemRequest { Name = "Banho", Price = 60m, DurationMinutes = 60 })).Id;
        return this;
    }

    public AppointmentRequest Slot(DateTime startUtc, Guid? serviceId = null) => new()
    {
        PetId = PetId,
        ServiceItemId = serviceId ?? ServiceId,
        ScheduledAtUtc = startUtc
    };
}
