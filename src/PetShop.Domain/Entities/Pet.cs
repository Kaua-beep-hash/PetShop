using PetShop.Domain.Enums;

namespace PetShop.Domain.Entities;

public class Pet : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public PetSpecies Species { get; set; }
    public string? Breed { get; set; }
    public DateOnly? BirthDate { get; set; }
    public Guid TutorId { get; set; }
    public Tutor? Tutor { get; set; }
}
