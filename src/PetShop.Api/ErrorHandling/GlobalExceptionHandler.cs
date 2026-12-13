using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PetShop.Domain.Exceptions;

namespace PetShop.Api.ErrorHandling;

/// <summary>
/// Converte exceções em respostas padronizadas (RFC 7807 - Problem Details).
/// Erros inesperados são registrados em log e nunca expõem detalhes internos ao cliente.
/// </summary>
public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger, IProblemDetailsService problemDetails)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        var (status, title) = exception switch
        {
            NotFoundException => (StatusCodes.Status404NotFound, "Recurso não encontrado"),
            ConflictException => (StatusCodes.Status409Conflict, "Conflito de dados"),
            // Corrida entre duas requisições (ex.: mesmo e-mail cadastrado ao mesmo tempo) barrada pelo banco.
            DbUpdateException => (StatusCodes.Status409Conflict, "Conflito de dados"),
            BusinessRuleException => (StatusCodes.Status422UnprocessableEntity, "Regra de negócio violada"),
            InvalidCredentialsException => (StatusCodes.Status401Unauthorized, "Não autenticado"),
            _ => (StatusCodes.Status500InternalServerError, "Erro interno do servidor")
        };

        if (status == StatusCodes.Status500InternalServerError)
            logger.LogError(exception, "Erro inesperado ao processar {Method} {Path}", context.Request.Method, context.Request.Path);
        else
            logger.LogWarning("{Title}: {Message}", title, exception.Message);

        context.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = exception switch
                {
                    // Nunca devolve a mensagem do banco ao cliente.
                    DbUpdateException => "Outra operação alterou estes dados ao mesmo tempo. Tente novamente.",
                    _ when status == StatusCodes.Status500InternalServerError =>
                        "Ocorreu um erro inesperado. Tente novamente mais tarde.",
                    _ => exception.Message
                }
            }
        });
    }
}
