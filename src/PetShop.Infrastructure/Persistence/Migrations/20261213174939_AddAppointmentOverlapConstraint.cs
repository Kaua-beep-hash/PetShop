using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PetShop.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddAppointmentOverlapConstraint : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Garante no banco o que o servico ja checa: um pet nao pode ter dois agendamentos ativos
            // sobrepostos. Sem isto, duas requisicoes simultaneas poderiam passar pela checagem do codigo.
            // O intervalo e [inicio, fim): horarios colados continuam permitidos.
            migrationBuilder.Sql("CREATE EXTENSION IF NOT EXISTS btree_gist;");
            migrationBuilder.Sql(@"
                ALTER TABLE ""Appointments""
                ADD CONSTRAINT ""EX_Appointments_PetId_NoOverlap""
                EXCLUDE USING gist (
                    ""PetId"" WITH =,
                    tstzrange(""ScheduledAtUtc"", ""EndsAtUtc"") WITH &&)
                WHERE (""Status"" <> 'Cancelled');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"ALTER TABLE ""Appointments"" DROP CONSTRAINT IF EXISTS ""EX_Appointments_PetId_NoOverlap"";");
        }
    }
}
