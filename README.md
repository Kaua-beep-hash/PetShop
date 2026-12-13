# PetCare 🐾

Sistema de gestão de um pet shop: **tutores, pets, catálogo de serviços e agendamentos**. API REST com autenticação JWT, CRUD completo, Swagger, testes automatizados e banco PostgreSQL em container Docker, mais uma interface web em React.

Projeto da disciplina **Desenvolvimento de Sistemas** (CEUB), em dupla: **Gabriel Moreira Souto Mayor** e **Kauã Oliveira Marques**. Professor: Daniel Lim Apo.

## Tecnologias

| Item | Tecnologia |
|---|---|
| Linguagem / Framework | C# 14 · .NET 10 · ASP.NET Core (Controllers) |
| ORM | Entity Framework Core 10 + Npgsql |
| Banco de dados | PostgreSQL 17 em container Docker |
| Interface web | React 19 + Vite, CSS puro (glassmorphism), pasta `frontend/` |
| Autenticação | JWT Bearer · senhas com PBKDF2-HMAC-SHA256 (600 mil iterações, salt por usuário) |
| Documentação | Swagger / OpenAPI (Swashbuckle) com comentários XML |
| Testes | xUnit (69 testes: unidade + API ponta a ponta; ~85% de cobertura de linhas) + EF Core InMemory |
| Containers | Dockerfile multi-stage + docker-compose |

## Arquitetura (Clean Architecture)

```
src/
├── PetShop.Domain          # Entidades, enums, regras do próprio domínio e exceções (sem dependências)
├── PetShop.Application     # Casos de uso (services), DTOs com validação, contratos (interfaces)
├── PetShop.Infrastructure  # EF Core, repositórios, hash de senha, geração do JWT
└── PetShop.Api             # Controllers, Swagger, autenticação, tratamento global de erros
                            # wwwroot/: gerado no build do Docker (interface React de frontend/)
tests/
└── PetShop.Tests           # Testes automatizados
frontend/                   # Interface web (React + Vite); no Docker é compilada e servida pela API
docs/                       # BRD, ERS (SRS), diagramas e planejamento
```

Regra de dependência: `Api → Application → Domain` e `Infrastructure → Application → Domain`. A camada Application define as interfaces (`IRepository<T>`, `IPasswordHasher`, `ITokenService`) e a Infrastructure as implementa.

## Como executar

### Opção 1 — Tudo em Docker (mais simples)

Pré-requisito: Docker Desktop.

```bash
docker compose up --build
```

Acesse o **sistema (tela de login) em http://localhost:8080/** e a documentação em **http://localhost:8080/swagger**. O schema do banco e alguns serviços iniciais (Banho, Tosa, Consulta) são criados automaticamente.

Para fixar senhas/chaves, copie `.env.example` para `.env` e ajuste. **Sem `JWT_KEY` no `.env`, a API gera uma chave aleatória a cada inicialização** (nenhuma chave fica pública no repositório; o efeito é que os logins expiram quando a API reinicia, e um aviso aparece no log). O banco **não publica nenhuma porta** no `docker-compose.yml`: só a API o alcança, dentro da rede do Docker, então a senha de demonstração (`petshop_dev`) não fica exposta. Defina `POSTGRES_PASSWORD` no `.env` se for usar um volume de banco em outro ambiente.

### Opção 2 — API local + banco em Docker

Pré-requisitos: .NET 10 SDK e Docker.

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d db   # publica o banco só em 127.0.0.1
dotnet run --project src/PetShop.Api
```

Acesse a URL exibida no console (por padrão http://localhost:5080/swagger). Rodando assim, a API não serve a interface web (a pasta `wwwroot` só é preenchida no build do Docker); para usá-la, siga a seção da interface abaixo.

### Interface React (pasta `frontend/`)

Interface nova em React + Vite com CSS puro, no estilo "vidro" (glassmorphism), com a paleta verde-azulada do sistema. No Docker ela é compilada junto com a API e servida na própria **porta 8080** (a tela de login do passo acima). O contêiner `frontend` do `docker-compose.dev.yml` (porta 5173) é só para desenvolver com recarga automática.

**Com Docker** (API, banco e interface juntos):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Abra <http://localhost:5173>. Na primeira execução o contêiner instala as dependências (leva um minuto).

**Sem Docker para o front** (precisa de Node 20+, com a API já no ar em `http://localhost:8080`):

```bash
cd frontend
cp .env.example .env.local   # opcional: VITE_API_URL (padrão http://localhost:8080)
npm install
npm run dev
```

Pontos importantes:

- **Telas:** login, cadastro do primeiro Admin (só aparece com o sistema vazio), painel, pets e tutores, agendamentos e atendentes (só Admin). O menu e as ações mudam conforme o perfil (Admin ou Atendente). A API não tem perfil de cliente nem endpoints de loja, nutrição ou comunidade, então essas telas ficaram de fora. O catálogo de serviços é só consultado na interface (aparece ao criar um agendamento): para criar ou editar serviços, use o Swagger.
- **CORS:** a API vem com CORS desligado. O `docker-compose.dev.yml` liga apenas para `http://localhost:5173` (variável `Cors__AllowedOrigins__0`). Para outra origem, defina essa variável; nunca use `*`.
- **Sessão:** o token fica em `sessionStorage` (some ao fechar a aba). Resposta 401 volta ao login; 409 mostra a mensagem da API.
- **Tema:** cores, blur e raios ficam em `frontend/src/theme.css`.

### Testes

```bash
dotnet test
```

Cobertura de linhas (sem contar o código gerado das migrations):

```bash
dotnet test --collect:"XPlat Code Coverage" --settings coverage.runsettings
```

Os testes não precisam de Docker: a API sobe em memória com banco EF InMemory. A restrição de agendamentos sobrepostos do PostgreSQL só existe no banco real, e foi verificada com requisições simultâneas contra um PostgreSQL de verdade (1 criado, os demais 409).

## Como usar a API

Pela **tela web** (`/`): no primeiro acesso, cadastre-se (você vira o Admin); depois faça login e use o painel (pets e tutores, agendamentos). O Admin cria os atendentes no menu **Atendentes**. Pelo Swagger/API:

1. `POST /api/auth/register` — **sem nenhum usuário no sistema**, qualquer pessoa cria o primeiro, que vira **Admin**. Depois disso, só um Admin autenticado cria novos usuários (sempre Attendant): sem token a resposta é 401 e, como atendente, 403. `GET /api/auth/status` informa se o cadastro público ainda está aberto.
2. `POST /api/auth/login` — retorna o token JWT.
3. No Swagger, clique em **Authorize** e cole o token.
4. Cadastre um tutor → um pet → crie um agendamento.

O arquivo `requests.http` tem esse fluxo pronto (VS Code com a extensão REST Client, ou Visual Studio).

### Endpoints

| Recurso | Endpoints | Permissão |
|---|---|---|
| Auth | `GET /api/auth/status`, `POST /api/auth/register`, `POST /api/auth/login` | Público (limitado a 10 req/min por IP); o cadastro só é público para o 1º usuário, depois exige Admin |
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

## Banco de dados e migrations

O schema é versionado com *migrations* do EF Core (`src/PetShop.Infrastructure/Persistence/Migrations`) e aplicado automaticamente quando a API sobe. A migration `AddAppointmentOverlapConstraint` cria no PostgreSQL uma restrição `EXCLUDE USING gist` que impede dois agendamentos ativos sobrepostos para o mesmo pet, inclusive em requisições simultâneas (a API responde 409). Para criar uma nova migration:

```bash
dotnet ef migrations add NomeDaMudanca --project src/PetShop.Infrastructure
```

> Bancos criados por versões antigas (que usavam `EnsureCreated`) não têm o histórico de migrations. Em ambiente de desenvolvimento, o mais simples é recriar o volume: `docker compose down -v`.

## Paginação

As listagens (`/api/tutors`, `/api/pets`, `/api/services`, `/api/appointments`) aceitam `?page=1&pageSize=20` (`pageSize` de 1 a 100). O total de registros vem no cabeçalho `X-Total-Count`. Sem esses parâmetros, a API devolve todos os registros, como a tela web espera.

## Decisões e limitações conhecidas

- O primeiro cadastro é livre por definição (é assim que o Admin nasce): em uma instalação nova, quem cadastrar primeiro vira Admin, então faça-o logo após subir o sistema. O banco garante um único Admin (índice único parcial), mesmo se dois primeiros cadastros chegarem ao mesmo tempo: o segundo recebe 409.
- O TLS deve terminar no servidor de borda/proxy; a API envia HSTS nas respostas HTTPS e cabeçalhos de segurança (CSP, X-Frame-Options, nosniff) em todas.
- Evoluções possíveis: refresh token, e-mail de lembrete de agendamento, paginação na tela web, perfil para gerenciar/desativar usuários.
