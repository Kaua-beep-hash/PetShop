using PetShop.Domain.Enums;

namespace PetShop.Domain.Entities;

public class User : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    /// <summary>Hash PBKDF2 com salt. Nunca armazenamos a senha em texto puro.</summary>
    public string PasswordHash { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Attendant;
}
