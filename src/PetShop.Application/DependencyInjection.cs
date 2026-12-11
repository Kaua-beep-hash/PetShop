using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using PetShop.Application.Services;

namespace PetShop.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.TryAddSingleton(TimeProvider.System);
        services.AddScoped<AuthService>();
        services.AddScoped<TutorService>();
        services.AddScoped<PetService>();
        services.AddScoped<ServiceItemService>();
        services.AddScoped<AppointmentService>();
        return services;
    }
}
