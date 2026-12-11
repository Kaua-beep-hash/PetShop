using Microsoft.EntityFrameworkCore;
using PetShop.Domain.Entities;

namespace PetShop.Infrastructure.Persistence;

public static class DbSeeder
{
    /// <summary>Carrega alguns serviços iniciais para facilitar a demonstração.</summary>
    public static async Task SeedAsync(PetShopDbContext db, CancellationToken ct = default)
    {
        if (await db.ServiceItems.AnyAsync(ct)) return;

        db.ServiceItems.AddRange(
            new ServiceItem { Name = "Banho", Description = "Banho completo com secagem", Price = 60m, DurationMinutes = 60 },
            new ServiceItem { Name = "Tosa higiênica", Description = "Tosa nas áreas de higiene", Price = 45m, DurationMinutes = 45 },
            new ServiceItem { Name = "Consulta veterinária", Description = "Avaliação clínica geral", Price = 150m, DurationMinutes = 30 });

        await db.SaveChangesAsync(ct);
    }
}
