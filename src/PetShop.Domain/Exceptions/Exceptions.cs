namespace PetShop.Domain.Exceptions;

/// <summary>Recurso não encontrado (HTTP 404).</summary>
public sealed class NotFoundException : Exception
{
    public NotFoundException(string message) : base(message) { }
    public NotFoundException(string resource, Guid id) : base($"{resource} com id '{id}' não encontrado.") { }
}

/// <summary>Operação em conflito com o estado atual dos dados (HTTP 409).</summary>
public sealed class ConflictException(string message) : Exception(message);

/// <summary>Violação de regra de negócio (HTTP 422).</summary>
public sealed class BusinessRuleException(string message) : Exception(message);

/// <summary>Falha de autenticação (HTTP 401). Mensagem genérica para não revelar se o e-mail existe.</summary>
public sealed class InvalidCredentialsException() : Exception("E-mail ou senha inválidos.");
