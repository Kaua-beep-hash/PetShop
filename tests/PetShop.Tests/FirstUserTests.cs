using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace PetShop.Tests;

/// <summary>Sistema recém-criado, sem nenhum usuário: o cadastro público existe só para criar o primeiro Admin.</summary>
public class FirstUserTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _factory;

    public FirstUserTests(ApiFactory factory) => _factory = factory;

    [Fact]
    public async Task EmptySystem_RegistrationIsOpen_AndFirstUserBecomesAdmin()
    {
        var client = _factory.CreateClient();

        var before = await client.GetFromJsonAsync<JsonElement>("/api/auth/status");
        var created = await client.PostAsJsonAsync("/api/auth/register",
            new { name = "Primeiro", email = "primeiro@petshop.test", password = "Senha@123" });
        var after = await client.GetFromJsonAsync<JsonElement>("/api/auth/status");
        var body = await created.Content.ReadFromJsonAsync<JsonElement>();

        Assert.True(before.GetProperty("registrationOpen").GetBoolean());
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal("Admin", body.GetProperty("role").GetString());
        Assert.False(after.GetProperty("registrationOpen").GetBoolean());
    }
}
