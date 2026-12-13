# PetShop API 🐾

API REST para gestão de um pet shop: **tutores, pets, catálogo de serviços e agendamentos**, com autenticação JWT, CRUD completo, Swagger, testes automatizados e banco PostgreSQL em container Docker.

Projeto da disciplina **Desenvolvimento de Sistemas** (CEUB), em dupla: **Gabriel Moreira Souto Mayor** e **Kauã Oliveira Marques**. Professor: Daniel Lim Apo.

## Tecnologias

| Item | Tecnologia |
|---|---|
| Linguagem / Framework | C# 14 · .NET 10 · ASP.NET Core (Controllers) |
| ORM | Entity Framework Core 10 + Npgsql |
| Banco de dados | PostgreSQL 17 em container Docker |
| Autenticação | JWT Bearer · senhas com PBKDF2-HMAC-SHA256 (600 mil iterações, salt por usuário) |
| Documentação | Swagger / OpenAPI (Swashbuckle) com comentários XML |
| Testes | xUnit (58 testes: unidade + API ponta a ponta) + EF Core InMemory |
| Containers | Dockerfile multi-stage + docker-compose |

## Arquitetura (Clean Architecture)

```
src/
├── PetShop.Domain          # Entidades, enums, regras do próprio domínio e exceções (sem dependências)
├── PetShop.Application     # Casos de uso (services), DTOs com validação, contratos (interfaces)
├── PetShop.Infrastructure  # EF Core, repositórios, hash de senha, geração do JWT
└── PetShop.Api             # Controllers, Swagger, autenticação, tratamento global de erros
                            # wwwroot/: tela de login e painel (HTML + JavaScript)
tests/
└── PetShop.Tests           # Testes automatizados
docs/                       # BRD, ERS (SRS), diagramas e planejamento
```

Regra de dependência: `Api → Application → Domain` e `Infrastructure → Application → Domain`. A camada Application define as interfaces (`IRepository<T>`, `IPasswordHasher`, `ITokenService`) e a Infrastructure as implementa.

## Como executar

### Opção 1 — Tudo em Docker (mais simples)

Pré-requisito: Docker Desktop.

```bash
docker compose up --build
```

Acesse a **tela de login em http://localhost:8080/** e a documentação em **http://localhost:8080/swagger**. O schema do banco e alguns serviços iniciais (Banho, Tosa, Consulta) são criados automaticamente.

Para fixar senhas/chaves, copie `.env.example` para `.env` e ajuste. **Sem `JWT_KEY` no `.env`, a API gera uma chave aleatória a cada inicialização** (nenhuma chave fica pública no repositório; o efeito é que os logins expiram quando a API reinicia, e um aviso aparece no log). A senha do banco de demonstração (`petshop_dev`) só é usada na rede interna do Docker, e a porta 5432 só é publicada em `127.0.0.1`; defina `POSTGRES_PASSWORD` antes de expor o sistema fora da sua máquina.

### Opção 2 — API local + banco em Docker

Pré-requisitos: .NET 10 SDK e Docker.

```bash
docker compose up -d db
dotnet run --project src/PetShop.Api
```

Acesse a URL exibida no console (por padrão http://localhost:5080/swagger).

### Testes

```bash
dotnet test
```

## Como usar a API

Pela **tela web** (`/`): cadastre-se, faça login e use o painel (tutores, pets, serviços e agendamentos). Pelo Swagger/API:

1. `POST /api/auth/register` — cria um usuário. **O primeiro usuário cadastrado é Admin**; os demais são Attendant.
2. `POST /api/auth/login` — retorna o token JWT.
3. No Swagger, clique em **Authorize** e cole o token.
4. Cadastre um tutor → um pet → crie um agendamento.

O arquivo `requests.http` tem esse fluxo pronto (VS Code com a extensão REST Client, ou Visual Studio).

### Endpoints

| Recurso | Endpoints | Permissão |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` | Público (limitado a 10 req/min por IP) |
| Tutores | `GET/POST /api/tutors`, `GET/PUT/DELETE /api/tutors/{id}` | Logado · DELETE só Admin |
| Pets | `GET/POST /api/pets`, `GET/PUT/DELETE /api/pets/{id}` | Logado · DELETE só Admin |
| Serviços | `GET/POST /api/services`, `GET/PUT/DELETE /api/services/{id}` | Leitura: logado · escrita: Admin |
| Agendamentos | `GET/POST /api/appointments`, `GET/PUT/DELETE /api/appointments/{id}`, `POST /{id}/cancel`, `POST /{id}/complete` | Logado · DELETE só Admin |
| Saúde | `GET /health` | Público |

### Regras de negócio principais

- Agendamento só para data/hora **futura**; o horário de término é calculado pela duração do serviço.
- Um pet **não pode ter dois agendamentos sobrepostos** (agendamentos cancelados liberam o horário).
- Serviço inativo não pode ser agendado.
- Só agendamentos `Scheduled` podem ser alterados, cancelados ou concluídos.
- Não é possível excluir tutor com pets, pet com agendamentos, nem serviço com agendamentos (HTTP 409).

### Tratamento de erros

Todas as falhas retornam **Problem Details (RFC 7807)**:

| Situação | HTTP |
|---|---|
| Validação de entrada | 400 |
| Não autenticado / credenciais inválidas | 401 |
| Sem permissão (perfil) | 403 |
| Recurso inexistente | 404 |
| Conflito (e-mail duplicado, horário ocupado, exclusão bloqueada) | 409 |
| Regra de negócio violada | 422 |
| Excesso de tentativas de login | 429 |
| Erro inesperado (detalhes só no log) | 500 |

## Segurança

- Senhas nunca são armazenadas em texto: PBKDF2-SHA256 + salt aleatório + comparação em tempo constante.
- Mensagem de login genérica (não revela se o e-mail existe).
- JWT assinado (HS256) com validação de emissor, audiência e expiração; a chave vem de configuração/variável de ambiente (`Jwt__Key`), nunca do código.
- Rate limiting por IP nos endpoints de autenticação; CORS não é habilitado (a tela web é servida pela própria API, na mesma origem).
- Container da API roda com usuário não-root.

## Documentação do projeto

- [`docs/BRD.md`](docs/BRD.md) — Requisitos de negócio
- [`docs/SRS.md`](docs/SRS.md) — Requisitos funcionais e não funcionais (ERS)
- [`docs/diagramas.md`](docs/diagramas.md) — Casos de uso, classes, ER e sequência
- [`docs/planejamento.md`](docs/planejamento.md) — Cronograma e divisão de tarefas

## Decisões e melhorias futuras

- O schema é criado com `EnsureCreated` para simplificar a execução; em produção, migrar para *migrations* do EF Core (`dotnet ef migrations add InitialCreate`).
- O cadastro de usuários é aberto para facilitar a demonstração; em produção, restringir ao Admin.
- Evoluções possíveis: paginação, refresh token, e-mail de lembrete de agendamento, front-end.
