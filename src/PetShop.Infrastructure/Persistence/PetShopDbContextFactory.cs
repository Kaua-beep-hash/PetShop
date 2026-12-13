using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace PetShop.Infrastructure.Persistence;

/// <summary>
/// Usada apenas pelas ferramentas do EF Core (<c>dotnet ef migrations add</c>): cria o contexto sem
/// subir a API nem conectar ao banco. A string de conexão abaixo não é usada em execução.
/// </summary>
public sealed class PetShopDbContextFactory : IDesignTimeDbContextFactory<PetShopDbContext>
{
    public PetShopDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<PetShopDbContext>()
            .UseNpgsql("Host=localhost;Database=petshop;Username=petshop;Password=design-time")
            .Options);
}
