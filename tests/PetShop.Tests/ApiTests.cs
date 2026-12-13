using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace PetShop.Tests;

/// <summary>Testes de ponta a ponta da API (HTTP, autenticação, perfis e erros em Problem Details).</summary>
public class ApiTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Health_IsPublic()
    {
        var response = await api.Anonymous.GetAsync("/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Responses_CarrySecurityHeaders()
    {
        var response = await api.Anonymous.GetAsync("/health");

        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
        Assert.Contains("default-src 'self'", response.Headers.GetValues("Content-Security-Policy").Single());
    }

    [Theory]
    [InlineData("/api/tutors")]
    [InlineData("/api/pets")]
    [InlineData("/api/services")]
    [InlineData("/api/appointments")]
    public async Task ProtectedEndpoints_WithoutToken_Return401(string url)
    {
        var response = await api.Anonymous.GetAsync(url);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Attendant_CannotCreateService_Gets403()
    {
        var response = await api.Attendant.PostAsJsonAsync("/api/services",
            new { name = "Hidratação", price = 30, durationMinutes = 30 });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Admin_CanCreateService_Gets201()
    {
        var response = await api.Admin.PostAsJsonAsync("/api/services",
            new { name = "Hidratação", price = 30, durationMinutes = 30 });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Attendant_CannotDeleteTutor_ButAdminCan()
    {
        var tutorId = await ApiFixture.CreateTutorAsync(api.Attendant);

        var denied = await api.Attendant.DeleteAsync($"/api/tutors/{tutorId}");
        var allowed = await api.Admin.DeleteAsync($"/api/tutors/{tutorId}");

        Assert.Equal(HttpStatusCode.Forbidden, denied.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, allowed.StatusCode);
    }

    [Fact]
    public async Task DeleteTutorWithPets_Returns409ProblemDetails()
    {
        var tutorId = await ApiFixture.CreateTutorAsync(api.Admin);
        await ApiFixture.CreatePetAsync(api.Admin, tutorId);

        var response = await api.Admin.DeleteAsync($"/api/tutors/{tutorId}");
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(409, problem.GetProperty("status").GetInt32());
        Assert.Equal("Conflito de dados", problem.GetProperty("title").GetString());
    }

    [Fact]
    public async Task UnknownTutor_Returns404ProblemDetails()
    {
        var response = await api.Admin.GetAsync($"/api/tutors/{Guid.NewGuid()}");
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal(404, problem.GetProperty("status").GetInt32());
    }

    [Fact]
    public async Task InvalidTutorPhone_Returns400WithValidationErrors()
    {
        var response = await api.Admin.PostAsJsonAsync("/api/tutors", new { name = "Maria", phone = "abcdefgh" });
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.True(problem.GetProperty("errors").TryGetProperty("Phone", out _));
    }

    [Fact]
    public async Task Register_WithWeakPassword_Returns400()
    {
        var response = await api.Anonymous.PostAsJsonAsync("/api/auth/register",
            new { name = "Ana", email = "fraca@petshop.test", password = "12345678" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CompleteFutureAppointment_Returns422()
    {
        var tutorId = await ApiFixture.CreateTutorAsync(api.Admin);
        var petId = await ApiFixture.CreatePetAsync(api.Admin, tutorId);
        var services = await api.Admin.GetFromJsonAsync<JsonElement>("/api/services");
        var serviceId = services[0].GetProperty("id").GetGuid();

        var created = await api.Admin.PostAsJsonAsync("/api/appointments", new
        {
            petId,
            serviceItemId = serviceId,
            scheduledAtUtc = DateTime.UtcNow.AddDays(3)
        });
        var appointmentId = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

        var response = await api.Admin.PostAsync($"/api/appointments/{appointmentId}/complete", null);

        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
    }

    [Fact]
    public async Task List_WithPaging_ReturnsPageAndTotalCountHeader()
    {
        for (var i = 0; i < 3; i++) await ApiFixture.CreateTutorAsync(api.Admin);

        var response = await api.Admin.GetAsync("/api/tutors?page=1&pageSize=2");
        var items = await response.Content.ReadFromJsonAsync<JsonElement>();
        var total = int.Parse(response.Headers.GetValues("X-Total-Count").Single());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(2, items.GetArrayLength());
        Assert.True(total >= 3);
    }

    [Fact]
    public async Task List_WithoutPaging_ReturnsEverything()
    {
        for (var i = 0; i < 3; i++) await ApiFixture.CreateTutorAsync(api.Admin);

        var response = await api.Admin.GetAsync("/api/tutors");
        var items = await response.Content.ReadFromJsonAsync<JsonElement>();
        var total = int.Parse(response.Headers.GetValues("X-Total-Count").Single());

        Assert.Equal(total, items.GetArrayLength());
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("pageSize=0")]
    [InlineData("pageSize=101")]
    public async Task List_WithInvalidPaging_Returns400(string query)
    {
        var response = await api.Admin.GetAsync("/api/tutors?" + query);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_AfterFirstUser_WithoutToken_Returns401()
    {
        var response = await api.Anonymous.PostAsJsonAsync("/api/auth/register",
            new { name = "Intruso", email = "intruso@petshop.test", password = "Senha@123" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Register_AsAttendant_Returns403()
    {
        var response = await api.Attendant.PostAsJsonAsync("/api/auth/register",
            new { name = "Outro", email = "outro@petshop.test", password = "Senha@123" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Register_AsAdmin_CreatesAttendant()
    {
        var response = await api.Admin.PostAsJsonAsync("/api/auth/register",
            new { name = "Nova Atendente", email = "nova@petshop.test", password = "Senha@123" });
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("Attendant", body.GetProperty("role").GetString());
    }

    [Fact]
    public async Task RegistrationStatus_IsClosedOnceThereIsAUser()
    {
        var body = await api.Anonymous.GetFromJsonAsync<JsonElement>("/api/auth/status");

        Assert.False(body.GetProperty("registrationOpen").GetBoolean());
    }

    [Fact]
    public async Task Login_WithWrongPassword_Returns401WithGenericMessage()
    {
        var response = await api.Anonymous.PostAsJsonAsync("/api/auth/login",
            new { email = "admin@petshop.test", password = "errada123" });
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("E-mail ou senha inválidos.", problem.GetProperty("detail").GetString());
    }
}

public class RateLimitTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    [Fact]
    public async Task Login_AfterTenAttemptsInAMinute_Returns429()
    {
        // O fixture já usou 2 requisições de cadastro; o limite é 10 por minuto por IP.
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 10; i++)
        {
            var r = await api.Anonymous.PostAsJsonAsync("/api/auth/login",
                new { email = "ninguem@petshop.test", password = "errada123" });
            statuses.Add(r.StatusCode);
        }

        Assert.Contains(HttpStatusCode.TooManyRequests, statuses);
        Assert.Equal(HttpStatusCode.Unauthorized, statuses[0]);
    }
}
