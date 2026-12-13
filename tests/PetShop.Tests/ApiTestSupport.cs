using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using PetShop.Infrastructure.Persistence;

namespace PetShop.Tests;

/// <summary>Sobe a API inteira em memória, trocando o PostgreSQL por um banco EF InMemory.</summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    private readonly string _dbName = Guid.NewGuid().ToString();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Jwt:Key", "chave-de-teste-com-mais-de-32-caracteres-0123456789");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<PetShopDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<PetShopDbContext>>();
            services.AddDbContext<PetShopDbContext>(o => o.UseInMemoryDatabase(_dbName));
        });
    }
}

/// <summary>Cria a API de teste e já deixa um Admin (primeiro cadastro) e um Attendant logados.</summary>
public sealed class ApiFixture : IAsyncLifetime
{
    public ApiFactory Factory { get; } = new();
    public HttpClient Anonymous { get; private set; } = null!;
    public HttpClient Admin { get; private set; } = null!;
    public HttpClient Attendant { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        Anonymous = Factory.CreateClient();
        Admin = await RegisterAsync("admin@petshop.test");        // o primeiro cadastro vira Admin
        Attendant = await RegisterAsync("atendente@petshop.test", Admin);   // só o Admin cria novos usuários
    }

    public Task DisposeAsync()
    {
        Anonymous.Dispose();
        Admin.Dispose();
        Attendant.Dispose();
        return Factory.DisposeAsync().AsTask();
    }

    private async Task<HttpClient> RegisterAsync(string email, HttpClient? requester = null)
    {
        var response = await (requester ?? Anonymous).PostAsJsonAsync("/api/auth/register",
            new { name = "Usuário de teste", email, password = "Senha@123" });
        response.EnsureSuccessStatusCode();
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        var client = Factory.CreateClient();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", body.GetProperty("token").GetString());
        return client;
    }

    public static async Task<Guid> CreateTutorAsync(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/tutors", new { name = "Maria Souza", phone = "61999990000" });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
    }

    public static async Task<Guid> CreatePetAsync(HttpClient client, Guid tutorId)
    {
        var response = await client.PostAsJsonAsync("/api/pets", new { name = "Thor", species = "Dog", tutorId });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
    }
}
