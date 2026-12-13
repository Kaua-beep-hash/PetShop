# Planejamento de atividades

**Projeto em dupla** · Disciplina: Desenvolvimento de Sistemas (CEUB) · Professor: Daniel Lim Apo

| Integrante |
|---|
| Gabriel Moreira Souto Mayor |
| Kauã Oliveira Marques |

Legenda de status: ✅ concluído · ☐ pendente.

## Cronograma (5 semanas)
| Semana | Fase | Atividades | Entregável | Status |
|---|---|---|---|---|
| 1 | Levantamento | Escolha do tema, pesquisa de domínio, BRD | `docs/BRD.md` | ✅ |
| 1 | Requisitos | RF, RNF, casos de uso | `docs/SRS.md` | ✅ |
| 2 | Modelagem | Diagramas de casos de uso, classes, ER e sequência | `docs/diagramas.md` | ✅ |
| 2 | Setup | Repositório GitHub, solução .NET, Docker + PostgreSQL | Repositório + `docker-compose.yml` | ✅ |
| 3 | Backend 1 | Domínio, EF Core, autenticação JWT, tratamento de erros | Login funcionando | ✅ |
| 3 | Backend 2 | CRUD de tutores, pets e serviços | Endpoints no Swagger | ✅ |
| 4 | Backend 3 | Agendamentos e regras de negócio | Endpoints + regras RN-02..RN-06 | ✅ |
| 4 | Qualidade | Testes automatizados, revisão de Clean Code | `dotnet test` verde (69 testes) | ✅ |
| 5 | Documentação | README, documento de evidências com prints | README + evidências (abaixo) | ✅ |
| 5 | Entrega | Ensaio e apresentação em sala | Apresentação | ☐ |

## Divisão de tarefas
O projeto é feito em dupla. Os papéis abaixo são assumidos pelos dois integrantes, que revisam o trabalho um do outro; o histórico de commits do repositório registra quem fez cada alteração.

| Papel assumido | Responsabilidades | Responsáveis |
|---|---|---|
| Analista de requisitos | BRD, SRS, regras de negócio | Gabriel e Kauã |
| Arquiteto | Diagramas, definição de camadas e tecnologias | Gabriel e Kauã |
| Desenvolvedor backend | API, banco, segurança, regras | Gabriel e Kauã |
| QA | Testes automatizados, testes manuais via Swagger | Gabriel e Kauã |
| DevOps | Docker, docker-compose, README | Gabriel e Kauã |

## Riscos
| Risco | Mitigação |
|---|---|
| Atraso nas regras de agendamento | Implementar CRUD primeiro; regras em seguida |
| Problemas de ambiente (Docker/.NET) | Validar `docker compose up` já na semana 2 |
| Pouco tempo para documentação | Escrever BRD/SRS antes de codificar |

## Evidências

Os prints do sistema foram gerados em 13/12/2026 a partir da versão atual do repositório, executada com `docker compose`, usando dados de exemplo fictícios.

### Histórico de commits no GitHub
Repositório: <https://github.com/Kaua-beep-hash/PetShop/commits/main>

![Histórico de commits no GitHub](img/evidencias/09-github-commits.png)

> O repositório não utiliza GitHub Issues nem Projects; o acompanhamento do trabalho é feito pelo histórico de commits acima e por este cronograma.

### Testes automatizados
Saída real do comando `dotnet test`: 69 testes passando (regras de negócio, validações e API ponta a ponta; cobertura de linhas de cerca de 85%).

![Resultado do dotnet test](img/evidencias/10-testes.png)

### Sistema em funcionamento

**Tela de login** (o cadastro público existe só para criar o primeiro Admin; depois o Admin cria os atendentes):

![Tela de login](img/evidencias/01-login.png)

**Painel inicial:**

![Painel inicial](img/evidencias/02-painel-inicio.png)

**Agendamentos:**

![Agendamentos](img/evidencias/03-agendamentos.png)

**Tutores e pets** (cadastro, edição e exclusão):

![Tutores e pets](img/evidencias/04-tutores-e-pets.png)

**Catálogo de serviços** (Admin edita, ativa/desativa e exclui):

![Serviços](img/evidencias/05-servicos.png)

**Área do Admin — gerenciar agendamentos:**

![Admin: agendamentos](img/evidencias/06-admin-agendamentos.png)

**Área do Admin — gerenciar tutores:**

![Admin: tutores](img/evidencias/07-admin-tutores.png)

**Área do Admin — criar atendentes:**

![Admin: criar atendentes](img/evidencias/11-admin-criar-atendentes.png)

**Documentação da API (Swagger):**

![Swagger](img/evidencias/08-swagger.png)
