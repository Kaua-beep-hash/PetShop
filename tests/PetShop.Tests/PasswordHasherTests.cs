using PetShop.Infrastructure.Security;

namespace PetShop.Tests;

public class PasswordHasherTests
{
    private readonly Pbkdf2PasswordHasher _hasher = new();

    [Fact]
    public void Verify_WithCorrectPassword_ReturnsTrue()
    {
        var hash = _hasher.Hash("Senha@123");
        Assert.True(_hasher.Verify("Senha@123", hash));
    }

    [Fact]
    public void Verify_WithWrongPassword_ReturnsFalse()
    {
        var hash = _hasher.Hash("Senha@123");
        Assert.False(_hasher.Verify("outra-senha1", hash));
    }

    [Fact]
    public void Hash_SamePasswordTwice_ProducesDifferentHashes_AndNeverStoresPlainText()
    {
        var first = _hasher.Hash("Senha@123");
        var second = _hasher.Hash("Senha@123");

        Assert.NotEqual(first, second);          // salt aleatório
        Assert.DoesNotContain("Senha@123", first);
    }

    [Fact]
    public void Verify_WithMalformedHash_ReturnsFalse()
    {
        Assert.False(_hasher.Verify("Senha@123", "isso-nao-e-um-hash"));
    }
}
