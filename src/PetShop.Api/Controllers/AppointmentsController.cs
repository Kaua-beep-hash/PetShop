using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PetShop.Application.Dtos;
using PetShop.Application.Services;
using PetShop.Domain.Enums;

namespace PetShop.Api.Controllers;

/// <summary>Agendamento de serviços para os pets.</summary>
[ApiController]
[Route("api/appointments")]
[Authorize]
[Produces("application/json")]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
public sealed class AppointmentsController(AppointmentService service) : ControllerBase
{
    /// <summary>Lista os agendamentos, ordenados por data.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AppointmentResponse>>> List([FromQuery] PageQuery query, CancellationToken ct)
    {
        var result = await service.ListAsync(query.ToRequest(), ct);
        Response.Headers["X-Total-Count"] = result.TotalCount.ToString();
        return Ok(result.Items);
    }

    /// <summary>Busca um agendamento pelo id.</summary>
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AppointmentResponse>> GetById(Guid id, CancellationToken ct) =>
        Ok(await service.GetAsync(id, ct));

    /// <summary>Cria um agendamento. A data deve ser futura e o pet não pode ter outro agendamento no mesmo horário.</summary>
    [HttpPost]
    [ProducesResponseType(typeof(AppointmentResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AppointmentResponse>> Create(AppointmentRequest request, CancellationToken ct)
    {
        var created = await service.ScheduleAsync(request, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    /// <summary>Reagenda/altera um agendamento ainda com status Scheduled.</summary>
    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AppointmentResponse>> Update(Guid id, AppointmentRequest request, CancellationToken ct) =>
        Ok(await service.RescheduleAsync(id, request, ct));

    /// <summary>Cancela um agendamento.</summary>
    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AppointmentResponse>> Cancel(Guid id, CancellationToken ct) =>
        Ok(await service.CancelAsync(id, ct));

    /// <summary>Marca um agendamento como concluído.</summary>
    [HttpPost("{id:guid}/complete")]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<AppointmentResponse>> Complete(Guid id, CancellationToken ct) =>
        Ok(await service.CompleteAsync(id, ct));

    /// <summary>Exclui um agendamento (somente Admin).</summary>
    [HttpDelete("{id:guid}")]
    [Authorize(Roles = nameof(UserRole.Admin))]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}
