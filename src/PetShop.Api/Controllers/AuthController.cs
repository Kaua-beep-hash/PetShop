using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using PetShop.Application.Dtos;
using PetShop.Application.Services;
using PetShop.Domain.Enums;

namespace PetShop.Api.Controllers;

/// <summary>Cadastro e login de usuários do sistema (retorna token JWT).</summary>
[ApiController]
[Route("api/auth")]
[AllowAnonymous]
[EnableRateLimiting("auth")]
[Produces("application/json")]
public sealed class AuthController(AuthService auth) : ControllerBase
{
    /// <summary>Informa se o cadastro público está aberto (só enquanto não existe nenhum usuário).</summary>
    // Só informa se o cadastro está aberto. Fica fora do limite para que abrir a tela de login
    // não gaste as tentativas de login do IP.
    [DisableRateLimiting]
    [HttpGet("status")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<ActionResult<RegistrationStatus>> Status(CancellationToken ct) =>
        Ok(new RegistrationStatus(await auth.IsRegistrationOpenAsync(ct)));

    /// <summary>
    /// Cria um usuário. Sem usuários no sistema, qualquer pessoa cria o primeiro, que vira Admin.
    /// Depois disso, só um Admin autenticado cria novos usuários (perfil Attendant).
    /// </summary>
    [HttpPost("register")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct)
    {
        if (!await auth.IsRegistrationOpenAsync(ct))
        {
            if (User.Identity?.IsAuthenticated != true) return Unauthorized();
            if (!User.IsInRole(nameof(UserRole.Admin))) return Forbid();
        }

        var response = await auth.RegisterAsync(request, ct);
        return StatusCode(StatusCodes.Status201Created, response);
    }

    /// <summary>Autentica o usuário e devolve um token JWT (Bearer).</summary>
    [HttpPost("login")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct) =>
        Ok(await auth.LoginAsync(request, ct));
}
