namespace PetShop.Domain.Entities;

/// <summary>Serviço oferecido pelo pet shop (banho, tosa, consulta...).</summary>
public class ServiceItem : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public int DurationMinutes { get; set; }
    public bool Active { get; set; } = true;
}
