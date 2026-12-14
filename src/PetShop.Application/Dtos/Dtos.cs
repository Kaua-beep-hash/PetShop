using System.ComponentModel.DataAnnotations;
using PetShop.Domain.Enums;

namespace PetShop.Application.Dtos;

// ---------- Auth ----------
public sealed record RegisterRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string Name { get; init; } = string.Empty;

    [Required, EmailAddress, StringLength(160)]
    public string Email { get; init; } = string.Empty;

    [Required, RegularExpression(@"^(?=.*[A-Za-z])(?=.*\d).{8,128}$",
        ErrorMessage = "A senha deve ter de 8 a 128 caracteres, com pelo menos uma letra e um número.")]
    public string Password { get; init; } = string.Empty;
}

public sealed record LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; init; } = string.Empty;

    [Required, StringLength(128)]
    public string Password { get; init; } = string.Empty;
}

public sealed record RegistrationStatus(bool RegistrationOpen);

public sealed record AuthResponse(string Token, DateTime ExpiresAtUtc, string Name, string Email, string Role);

// ---------- Tutor ----------
public sealed record TutorRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string Name { get; init; } = string.Empty;

    [Required, StringLength(30, MinimumLength = 8),
     RegularExpression(@"^\+?[0-9\s()\-]{8,30}$", ErrorMessage = "Telefone inválido: use apenas números, espaços, parênteses, hífen e um + opcional no início.")]
    public string Phone { get; init; } = string.Empty;

    [EmailAddress, StringLength(160)]
    public string? Email { get; init; }
}

public sealed record TutorResponse(Guid Id, string Name, string Phone, string? Email, DateTime CreatedAtUtc);

// ---------- Pet ----------
public sealed record PetRequest
{
    [Required, StringLength(100, MinimumLength = 1)]
    public string Name { get; init; } = string.Empty;

    [EnumDataType(typeof(PetSpecies))]
    public PetSpecies Species { get; init; }

    [StringLength(80)]
    public string? Breed { get; init; }

    public DateOnly? BirthDate { get; init; }

    [Required]
    public Guid TutorId { get; init; }
}

public sealed record PetResponse(Guid Id, string Name, PetSpecies Species, string? Breed, DateOnly? BirthDate, Guid TutorId, string? TutorName);

// ---------- Serviço ----------
public sealed record ServiceItemRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string Name { get; init; } = string.Empty;

    [StringLength(300)]
    public string? Description { get; init; }

    [Range(typeof(decimal), "0.01", "100000", ParseLimitsInInvariantCulture = true)]
    public decimal Price { get; init; }

    [Range(5, 480)]
    public int DurationMinutes { get; init; }

    public bool Active { get; init; } = true;
}

public sealed record ServiceItemResponse(Guid Id, string Name, string? Description, decimal Price, int DurationMinutes, bool Active);

// ---------- Agendamento ----------
public sealed record AppointmentRequest
{
    [Required]
    public Guid PetId { get; init; }

    [Required]
    public Guid ServiceItemId { get; init; }

    /// <summary>Data/hora de início (UTC, ex.: 2026-12-10T14:00:00Z).</summary>
    [Required]
    public DateTime ScheduledAtUtc { get; init; }

    [StringLength(500)]
    public string? Notes { get; init; }
}

public sealed record AppointmentResponse(
    Guid Id, Guid PetId, string PetName, Guid ServiceItemId, string ServiceName,
    DateTime ScheduledAtUtc, DateTime EndsAtUtc, AppointmentStatus Status, string? Notes);
