using PetShop.Application.Abstractions;
using PetShop.Application.Dtos;
using PetShop.Domain.Entities;
using PetShop.Domain.Enums;
using PetShop.Domain.Exceptions;

namespace PetShop.Application.Services;

public sealed class AuthService(IUserRepository users, IPasswordHasher hasher, ITokenService tokens)
{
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

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var user = await users.GetByEmailAsync(Normalize(request.Email), ct);
        if (user is null || !hasher.Verify(request.Password, user.PasswordHash))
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
