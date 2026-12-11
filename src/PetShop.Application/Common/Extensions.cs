namespace PetShop.Application.Common;

public static class DateTimeExtensions
{
    /// <summary>Normaliza qualquer DateTime para UTC (valores sem 'Kind' são tratados como UTC).</summary>
    public static DateTime ToUtc(this DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
    };
}
