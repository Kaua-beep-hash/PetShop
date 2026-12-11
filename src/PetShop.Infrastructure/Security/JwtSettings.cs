namespace PetShop.Infrastructure.Security;

public sealed class JwtSettings
{
    public const string SectionName = "Jwt";

    /// <summary>Chave secreta de assinatura (mínimo 32 caracteres). Nunca versionar a chave real.</summary>
    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = "PetShop.Api";
    public string Audience { get; set; } = "PetShop.Client";
    public int ExpirationMinutes { get; set; } = 60;
}
