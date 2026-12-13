using System.ComponentModel.DataAnnotations;
using PetShop.Application.Common;

namespace PetShop.Api.Controllers;

/// <summary>
/// Paginação opcional das listagens. Sem <c>page</c> e <c>pageSize</c>, devolve todos os registros.
/// O total de registros vem no cabeçalho <c>X-Total-Count</c>.
/// </summary>
public sealed class PageQuery
{
    /// <summary>Número da página, a partir de 1.</summary>
    [Range(1, int.MaxValue)]
    public int? Page { get; init; }

    /// <summary>Itens por página (1 a 100; padrão 20 quando só a página é informada).</summary>
    [Range(1, 100)]
    public int? PageSize { get; init; }

    public PageRequest? ToRequest() =>
        Page is null && PageSize is null ? null : new PageRequest(Page ?? 1, PageSize ?? 20);
}
