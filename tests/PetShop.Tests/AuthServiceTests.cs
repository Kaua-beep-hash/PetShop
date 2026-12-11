using PetShop.Application.Dtos;
using PetShop.Application.Services;
using PetShop.Domain.Exceptions;
using PetShop.Infrastructure.Persistence;
using PetShop.Infrastructure.Security;

namespace PetShop.Tests;

public class AuthServiceTests
{
    private static AuthService CreateService() =>
        new(new UserRepository(TestDb.Create()), new Pbkdf2PasswordHasher(), new FakeTokenService());

    private static RegisterRequest NewUser(string email = "ana@petshop.com") =>
        new() { Name = "Ana", Email = email, Password = "Senha@123" };

    [Fact]
    public async Task Register_FirstUserIsAdmin_SecondIsAttendant()
    {
        var service = CreateService();

        var first = await service.RegisterAsync(NewUser("ana@petshop.com"));
        var second = await service.RegisterAsync(NewUser("bia@petshop.com"));

        Assert.Equal("Admin", first.Role);
        Assert.Equal("Attendant", second.Role);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ThrowsConflict()
    {
        var service = CreateService();
        await service.RegisterAsync(NewUser("ana@petshop.com"));

        await Assert.ThrowsAsync<ConflictException>(() => service.RegisterAsync(NewUser("ANA@petshop.com")));
    }

    [Fact]
    public async Task Login_WithValidCredentials_ReturnsToken()
    {
        var service = CreateService();
        await service.RegisterAsync(NewUser());

        var result = await service.LoginAsync(new LoginRequest { Email = "ana@petshop.com", Password = "Senha@123" });

        Assert.Equal("fake-token", result.Token);
    }

    [Fact]
    public async Task Login_WithWrongPassword_ThrowsInvalidCredentials()
    {
        var service = CreateService();
        await service.RegisterAsync(NewUser());

        await Assert.ThrowsAsync<InvalidCredentialsException>(() =>
            service.LoginAsync(new LoginRequest { Email = "ana@petshop.com", Password = "errada123" }));
    }

    [Fact]
    public async Task Login_WithUnknownEmail_ThrowsInvalidCredentials()
    {
        var service = CreateService();

        await Assert.ThrowsAsync<InvalidCredentialsException>(() =>
            service.LoginAsync(new LoginRequest { Email = "ninguem@petshop.com", Password = "Senha@123" }));
    }
}
