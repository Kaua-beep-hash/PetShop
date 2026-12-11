# Planejamento de atividades
Projeto individual. Ajuste as datas ao calendário da disciplina e marque o status real de cada entrega (inclua prints do GitHub Projects/Issues e dos commits como evidência).

## Cronograma (5 semanas)
| Semana | Fase | Atividades | Entregável | Status |
|---|---|---|---|---|
| 1 | Levantamento | Escolha do tema, entrevistas/pesquisa de domínio, BRD | `docs/BRD.md` | ☐ |
| 1 | Requisitos | RF, RNF, casos de uso | `docs/SRS.md` | ☐ |
| 2 | Modelagem | Diagramas de casos de uso, classes, ER e sequência | `docs/diagramas.md` | ☐ |
| 2 | Setup | Repositório GitHub, solução .NET, Docker + PostgreSQL | Repositório + `docker-compose.yml` | ☐ |
| 3 | Backend 1 | Domínio, EF Core, autenticação JWT, tratamento de erros | Login funcionando | ☐ |
| 3 | Backend 2 | CRUD de tutores, pets e serviços | Endpoints no Swagger | ☐ |
| 4 | Backend 3 | Agendamentos e regras de negócio | Endpoints + regras RN-02..RN-06 | ☐ |
| 4 | Qualidade | Testes automatizados, revisão de Clean Code | `dotnet test` verde | ☐ |
| 5 | Documentação | README, documento de evidências com prints | README + evidências | ☐ |
| 5 | Entrega | Ensaio e apresentação em sala | Apresentação | ☐ |

## Divisão de tarefas
Como o projeto é individual, todas as tarefas são do autor. Para evidenciar a organização, crie no GitHub um **Project (Kanban)** com as colunas *A fazer / Fazendo / Feito* e uma *issue* para cada linha do cronograma.

| Papel assumido | Responsabilidades |
|---|---|
| Analista de requisitos | BRD, SRS, regras de negócio |
| Arquiteto | Diagramas, definição de camadas e tecnologias |
| Desenvolvedor backend | API, banco, segurança, regras |
| QA | Testes automatizados, testes manuais via Swagger |
| DevOps | Docker, docker-compose, README |

## Riscos
| Risco | Mitigação |
|---|---|
| Atraso nas regras de agendamento | Implementar CRUD primeiro; regras em seguida |
| Problemas de ambiente (Docker/.NET) | Validar `docker compose up` já na semana 2 |
| Pouco tempo para documentação | Escrever BRD/SRS antes de codificar |
