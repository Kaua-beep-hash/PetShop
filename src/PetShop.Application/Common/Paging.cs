namespace PetShop.Application.Common;

/// <summary>Pedido de uma página de resultados (página começa em 1).</summary>
public sealed record PageRequest(int Page, int PageSize)
{
    public int Skip => (Page - 1) * PageSize;
}

/// <summary>Itens da página pedida e o total de registros (para montar a paginação).</summary>
public sealed record PagedList<T>(IReadOnlyList<T> Items, int TotalCount);
