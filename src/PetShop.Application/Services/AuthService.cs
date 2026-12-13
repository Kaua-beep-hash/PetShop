using PetShop.Application.Abstractions;
using PetShop.Application.Dtos;
using PetShop.Domain.Entities;
using PetShop.Domain.Enums;
using PetShop.Domain.Exceptions;

namespace PetShop.Application.Services;

public sealed class AuthService(IUserRepository users, IPasswordHasher hasher, ITokenService tokens)
{
    // Hash PBKDF2 (600 mil iterações) de uma senha que ninguém usa; serve só para igualar o tempo do login.
    private const string DummyHash =
        "pbkdf2-sha256$600000$H4RHG6NbPJ+asnQjhU3PEw==$i06cEWXGYWpD2upmyxE4WbvRSbkV8Vb/Q/jxnvZ1qxE=";

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var email = Normalize(request.Email);
        if (await users.GetByEmailAsync(email, ct) is not null)
            throw new ConflictException("Já existe um usuário cadastrado com este e-mail.");

        // Regra: o primeiro usuário do sistema é o administrador; os demais são atendentes.
        var isFirstUser = !await users.AnyAsync(ct);

        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email,
            PasswordHash = hasher.Hash(request.Password),
            Role = isFirstUser ? UserRole.Admin : UserRole.Attendant
        };

        await users.AddAsync(user, ct);
        await users.SaveChangesAsync(ct);
        return BuildResponse(user);
    }

    /// <summary>Indica se ainda não há usuários (o cadastro público só existe para criar o primeiro Admin).</summary>
    public async Task<bool> IsRegistrationOpenAsync(CancellationToken ct = default) => !await users.AnyAsync(ct);

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await users.GetByEmailAsync(Normalize(request.Email), ct);

        // Mesmo sem usuário, verifica contra um hash descartável: o tempo de resposta
        // fica igual e não revela se o e-mail está cadastrado.
        var storedHash = user?.PasswordHash ?? DummyHash;
        var passwordOk = hasher.Verify(request.Password, storedHash);
        if (user is null || !passwordOk)
            throw new InvalidCredentialsException();

        return BuildResponse(user);
    }

    private AuthResponse BuildResponse(User user)
    {
        var token = tokens.Generate(user);
        return new AuthResponse(token.Token, token.ExpiresAtUtc, user.Name, user.Email, user.Role.ToString());
    }

    private static string Normalize(string email) => email.Trim().ToLowerInvariant();
}
