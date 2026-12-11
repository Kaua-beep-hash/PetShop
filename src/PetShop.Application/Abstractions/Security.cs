using PetShop.Domain.Entities;

namespace PetShop.Application.Abstractions;

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string storedHash);
}

public sealed record TokenResult(string Token, DateTime ExpiresAtUtc);

public interface ITokenService
{
    TokenResult Generate(User user);
}
