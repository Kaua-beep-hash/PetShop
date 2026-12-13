CEUB – Centro Universitário de Brasília

Disciplina: Desenvolvimento de Sistemas · Projeto Final

**DOCUMENTO DE ESPECIFICAÇÃO DE REQUISITOS DE SOFTWARE (ERS)**

*Software Requirements Specification (SRS)*

**Pawfect Care**

Sistema de pet shop e agendamento de serviços

**Integrantes:** Gabriel Moreira Souto Mayor · Kauã Oliveira Marques

**Professor:** Daniel Lim Apo

**Versão:** 1.0

Brasília, dezembro de 2026

**Sumário**

1\. Introdução

2\. Descrição Geral

3\. Requisitos Funcionais

4\. Requisitos Não Funcionais

5\. Regras de Negócio

6\. Modelos e Diagramas

7\. Critérios de Aceitação

**Histórico de revisões**

| **Versão** | **Data**      | **Descrição**               | **Autor**       |
|------------|---------------|-----------------------------|-----------------|
| 1.0        | Dezembro/2026 | Versão inicial do documento | Gabriel Moreira Souto Mayor e Kauã Oliveira Marques |

# 1. Introdução

## 1.1 Objetivo do documento

Este documento especifica os requisitos do sistema Pawfect Care, desenvolvido como Projeto Final da disciplina Desenvolvimento de Sistemas. Ele descreve o que o sistema deve fazer (requisitos funcionais), com que qualidade deve fazê-lo (requisitos não funcionais), quais regras do negócio ele deve respeitar e como saber se cada requisito foi implementado corretamente (critérios de aceitação).

Público-alvo: professor avaliador, desenvolvedores, responsáveis por testes e qualquer pessoa que precise entender o comportamento esperado do sistema.

## 1.2 Escopo do sistema

O Pawfect Care é um sistema para a gestão de um pet shop de pequeno porte. Ele permite cadastrar tutores (donos) e seus pets, manter o catálogo de serviços (banho, tosa, consulta veterinária etc.) e agendar atendimentos, evitando horários conflitantes. O acesso é feito por uma API REST com autenticação, acompanhada de uma tela web de login e de um painel de operação.

**Problema que resolve:** em pet shops que controlam clientes e horários em cadernos ou planilhas, ocorrem agendamentos duplicados, dados espalhados e falta de controle de quem pode alterar ou excluir informações.

**Dentro do escopo**

- Cadastro e login de usuários, com perfis Admin e Attendant.

- CRUD completo de tutores, pets, serviços e agendamentos.

- Cancelamento e conclusão de atendimentos.

- Interface web de login e painel; documentação interativa da API (Swagger).

**Fora do escopo desta versão**

- Pagamentos, cobrança e emissão de notas.

- Notificações por e-mail, SMS ou WhatsApp.

- Controle de estoque de produtos e relatórios gerenciais.

- Aplicativo móvel e autoatendimento do tutor (o tutor não acessa o sistema).

## 1.3 Definições, acrônimos e abreviações

| **Termo**         | **Definição**                                                                                                         |
|-------------------|-----------------------------------------------------------------------------------------------------------------------|
| ERS / SRS         | Documento de Especificação de Requisitos de Software / Software Requirements Specification.                           |
| BRD               | Business Requirements Document – documento de requisitos de negócio.                                                  |
| RF / RNF / RN     | Requisito Funcional / Requisito Não Funcional / Regra de Negócio.                                                     |
| CA                | Critério de Aceitação.                                                                                                |
| UC                | Caso de Uso (Use Case).                                                                                               |
| API               | Application Programming Interface – interface de programação que outros sistemas e telas usam para acessar o sistema. |
| REST              | Estilo de API sobre HTTP, com recursos identificados por URLs e verbos GET, POST, PUT e DELETE.                       |
| CRUD              | Create, Read, Update, Delete – criar, consultar, atualizar e excluir.                                                 |
| JWT               | JSON Web Token – token assinado que comprova a identidade do usuário autenticado.                                     |
| PBKDF2            | Algoritmo de derivação de chave usado para armazenar senhas de forma segura (hash com salt).                          |
| ORM / EF Core     | Object-Relational Mapping / Entity Framework Core – mapeia classes C# para tabelas do banco.                          |
| DTO               | Data Transfer Object – objeto que define o formato dos dados enviados e recebidos pela API.                           |
| Swagger / OpenAPI | Documentação interativa da API, com possibilidade de testar os endpoints no navegador.                                |
| Problem Details   | Formato padrão de resposta de erro em JSON (RFC 7807).                                                                |
| CORS              | Mecanismo do navegador que controla quais origens podem chamar a API.                                                 |
| UTC               | Tempo Universal Coordenado, usado para gravar todas as datas e horas.                                                 |
| Docker            | Plataforma de containers usada para executar o banco de dados e a API de forma padronizada.                           |
| Tutor             | Pessoa responsável por um ou mais pets (cliente do pet shop).                                                         |
| Pet               | Animal atendido, vinculado a exatamente um tutor.                                                                     |
| Serviço           | Item do catálogo com nome, preço e duração (por exemplo, Banho de 60 minutos).                                        |
| Agendamento       | Reserva de um serviço para um pet em uma data e hora, com status Scheduled, Completed ou Cancelled.                   |
| Admin / Attendant | Perfis de usuário: administrador (acesso total) e atendente (operação do dia a dia).                                  |

## 1.4 Referências

- Enunciado do Projeto Final e do Projeto de Desenvolvimento de Sistemas (CEUB).

- BRD do projeto (docs/BRD.md do repositório).

- RFC 7807 – Problem Details for HTTP APIs.

- OWASP – Password Storage Cheat Sheet.

- Documentação oficial do .NET, ASP.NET Core e Entity Framework Core.

## 1.5 Visão geral do documento

A seção 2 descreve o produto, seus usuários e restrições. As seções 3, 4 e 5 trazem os requisitos funcionais, não funcionais e as regras de negócio. A seção 6 reúne os diagramas e a seção 7 define os critérios de aceitação, ligando cada requisito à forma de verificá-lo.

# 2. Descrição Geral

## 2.1 Perspectiva do produto

O Pawfect Care é um sistema novo e independente, sem integração com outros sistemas. Ele é composto por uma API REST em C# (.NET 10), um banco de dados PostgreSQL executado em container Docker e uma interface web simples servida pela própria API. A documentação interativa fica disponível em /swagger.

| **Interface**            | **Descrição**                                                                           |
|--------------------------|-----------------------------------------------------------------------------------------|
| Interface com o usuário  | Tela web (HTML e JavaScript) com login, cadastro e painel; Swagger UI para uso técnico. |
| Interface de software    | API REST em JSON, protegida por token JWT (cabeçalho Authorization: Bearer).            |
| Interface com o banco    | PostgreSQL 17 acessado via Entity Framework Core e Npgsql.                              |
| Interface de implantação | Dockerfile da API e docker-compose com os serviços api e db.                            |

O diagrama de contexto está na seção 6.1.

## 2.2 Funções do sistema

- **Autenticação e acesso:** cadastro, login e controle de perfis.

- **Tutores:** cadastro e manutenção dos donos dos pets.

- **Pets:** cadastro e manutenção dos animais, sempre ligados a um tutor.

- **Serviços:** catálogo com preço, duração e situação (ativo ou inativo).

- **Agendamentos:** reserva de horários sem conflito, reagendamento, cancelamento e conclusão.

- **Interface web e documentação:** tela de login, painel de operação e Swagger.

## 2.3 Usuários e stakeholders

| **Papel**                              | **Descrição**                                       | **Principais interesses**                                    |
|----------------------------------------|-----------------------------------------------------|--------------------------------------------------------------|
| Visitante                              | Pessoa ainda não autenticada.                       | Cadastrar-se e fazer login.                                  |
| Atendente (Attendant)                  | Funcionário que opera o dia a dia.                  | Cadastrar tutores e pets, agendar e acompanhar atendimentos. |
| Administrador (Admin)                  | Responsável pelo pet shop; herda tudo do atendente. | Gerenciar o catálogo de serviços e excluir registros.        |
| Proprietário (stakeholder)             | Dono do negócio.                                    | Agenda organizada, sem conflitos, com dados centralizados.   |
| Tutor / cliente (stakeholder indireto) | Dono do pet; não acessa o sistema.                  | Ter o atendimento do seu pet registrado corretamente.        |
| Professor / avaliador                  | Avalia o projeto.                                   | Requisitos atendidos, documentação e qualidade do código.    |
| Desenvolvedores                        | Equipe do projeto.                                  | Manutenibilidade, testes e clareza dos requisitos.           |

## 2.4 Ambiente operacional

- Servidor ou computador com Docker (a API e o banco rodam em containers) ou .NET 10 SDK para execução local.

- Usuários acessam por navegador web moderno.

## 2.5 Restrições

- Backend em C# com .NET, API REST e arquitetura limpa (exigência do enunciado).

- Banco de dados em container Docker e acesso por framework ORM.

- Mínimo de 5 testes automatizados, Swagger documentado, tela e lógica de login, CRUD completo e tratamento de erros.

- Todas as datas e horas são armazenadas em UTC.

- Prazo de entrega: 14/12/2026.

## 2.6 Premissas e dependências

- Docker está instalado e em execução no ambiente de uso.

- Há acesso à internet na primeira execução, para baixar imagens e pacotes.

- Um pet só pode estar em um atendimento por vez; a capacidade de atendimento do estabelecimento não é modelada nesta versão.

- O cadastro público existe apenas enquanto não há nenhum usuário (cria o primeiro Admin); depois disso só o Admin cria usuários.

- A chave de assinatura do JWT é fornecida por configuração do ambiente.

# 3. Requisitos Funcionais

Os requisitos estão organizados por módulo. Prioridade: Essencial (o sistema não cumpre seu objetivo sem ele) ou Importante.

## 3.1 Módulo Autenticação e acesso

| **ID** | **Requisito**                                                                                                                                                                       | **Prioridade** | **Regras**   |
|--------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|--------------|
| RF-01  | O sistema deve permitir o cadastro de usuário com nome, e-mail e senha (de 8 a 128 caracteres, com ao menos uma letra e um número), recusando e-mail já cadastrado. O cadastro é público só para o primeiro usuário (Admin); depois, só um Admin autenticado cadastra (perfil Attendant).                 | Essencial      | RN-08, RN-11 |
| RF-02  | O sistema deve autenticar o usuário por e-mail e senha e emitir um token JWT com prazo de validade. Todos os endpoints, exceto o cadastro do primeiro usuário, o status de cadastro, o login e o health, devem exigir token válido. | Essencial      | RN-09        |

## 3.2 Módulo Tutores

| **ID** | **Requisito**                                                                                                                  | **Prioridade** | **Regras** |
|--------|--------------------------------------------------------------------------------------------------------------------------------|----------------|------------|
| RF-03  | O sistema deve permitir criar, listar, consultar, atualizar e excluir tutores (nome e telefone obrigatórios; e-mail opcional). | Essencial      | RN-07      |

## 3.3 Módulo Pets

| **ID** | **Requisito**                                                                                                                                                 | **Prioridade** | **Regras**          |
|--------|---------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|---------------------|
| RF-04  | O sistema deve permitir criar, listar, consultar, atualizar e excluir pets (nome, espécie, raça, data de nascimento), sempre vinculados a um tutor existente. | Essencial      | RN-01, RN-07, RN-10 |

## 3.4 Módulo Serviços

| **ID** | **Requisito**                                                                                                                                                                                                         | **Prioridade** | **Regras**   |
|--------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|--------------|
| RF-05  | O sistema deve permitir criar, listar, consultar, atualizar e excluir serviços (nome, descrição, preço, duração de 5 a 480 minutos e situação ativo/inativo). Todos os usuários logados consultam; só o Admin altera. | Essencial      | RN-07, RN-09 |

## 3.5 Módulo Agendamentos

| **ID** | **Requisito**                                                                                                                                            | **Prioridade** | **Regras**          |
|--------|----------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|---------------------|
| RF-06  | O sistema deve permitir criar, listar (ordenado por data), consultar, reagendar e excluir agendamentos, calculando automaticamente o horário de término. | Essencial      | RN-02, RN-03, RN-06 |
| RF-07  | O sistema deve permitir cancelar e concluir um agendamento com status Scheduled.                                                                         | Essencial      | RN-06               |
| RF-08  | O sistema deve impedir agendamentos no passado e agendamentos sobrepostos para o mesmo pet.                                                              | Essencial      | RN-02, RN-04        |
| RF-09  | O sistema deve impedir o agendamento de serviços inativos.                                                                                               | Importante     | RN-05               |

## 3.6 Módulo Integridade e permissões

| **ID** | **Requisito**                                                                                                            | **Prioridade** | **Regras**   |
|--------|--------------------------------------------------------------------------------------------------------------------------|----------------|--------------|
| RF-10  | O sistema deve bloquear exclusões que quebrem vínculos: tutor com pets, pet com agendamentos e serviço com agendamentos. | Essencial      | RN-07        |
| RF-11  | O sistema deve restringir ao perfil Admin a exclusão de registros e a escrita no catálogo de serviços.                   | Essencial      | RN-08, RN-09 |

## 3.7 Módulo Interface e documentação

| **ID** | **Requisito**                                                                                                                                                                              | **Prioridade** | **Regras** |
|--------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|------------|
| RF-12  | O sistema deve expor documentação interativa (Swagger) de todos os endpoints, com autenticação por token.                                                                                  | Essencial      | —          |
| RF-13  | O sistema deve oferecer tela web de login (com cadastro do primeiro Admin) e um painel para operar tutores, pets, serviços e agendamentos, exibindo mensagens de erro compreensíveis e permitindo sair (logout). | Essencial      | —          |
| RF-14  | O sistema deve permitir que o Admin crie usuários Attendant pela tela web (Área do Admin) e pela API. | Importante | RN-08, RN-09 |

# 4. Requisitos Não Funcionais

As metas marcadas como “meta” são objetivos de projeto que não foram medidos formalmente nesta versão.

| **ID** | **Categoria**      | **Requisito**                                                                                                                                            | **Verificação**                  |
|--------|--------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------|
| RNF-01 | Segurança          | Senhas armazenadas com PBKDF2-HMAC-SHA256, salt aleatório por usuário e 600 mil iterações; nunca em texto puro.                                          | Teste automatizado               |
| RNF-02 | Segurança          | Endpoints protegidos por JWT (assinatura, emissor, audiência e expiração validados); chave vem de configuração, nunca do código.                         | Teste manual (Swagger)           |
| RNF-03 | Segurança          | Limite de 10 requisições por minuto, por IP, nos endpoints de autenticação; CORS não habilitado (a tela web usa a mesma origem da API).                                                | Teste manual                     |
| RNF-04 | Confiabilidade     | Erros devolvidos em Problem Details (RFC 7807); falhas inesperadas não expõem detalhes internos.                                                         | Teste manual e revisão de código |
| RNF-05 | Manutenibilidade   | Arquitetura em camadas (Domain, Application, Infrastructure, Api) com dependências apontando para o domínio.                                             | Revisão de código                |
| RNF-06 | Qualidade          | Mínimo de 5 testes automatizados (a solução tem 69), executáveis com dotnet test, sem depender de Docker.                                                | dotnet test                      |
| RNF-07 | Portabilidade      | Banco e API executáveis com um único comando (docker compose up).                                                                                        | Teste manual                     |
| RNF-08 | Usabilidade da API | Respostas em JSON, enums como texto, códigos HTTP semânticos e mensagens de validação claras.                                                            | Teste manual (Swagger)           |
| RNF-09 | Desempenho         | Operações CRUD comuns devem responder em menos de 500 ms em ambiente local.                                                                              | Meta (não medida)                |
| RNF-10 | Dados              | Datas em UTC; valores monetários com precisão decimal(10,2); e-mail de usuário único.                                                                    | Revisão do modelo                |
| RNF-11 | Disponibilidade    | A API deve oferecer o endpoint /health para monitoramento. Em produção, recomenda-se reinício automático do container. Meta de 99% em horário comercial. | Teste manual do /health; meta    |
| RNF-12 | Escalabilidade     | A API não guarda sessão em memória (autenticação por token), permitindo várias instâncias; o banco roda como serviço separado.                           | Revisão de arquitetura           |
| RNF-13 | Usabilidade        | A tela web usa português, layout adaptável a telas menores e mostra o motivo de cada erro (por exemplo, horário ocupado).                                | Teste manual                     |
| RNF-14 | Observabilidade    | Erros inesperados são registrados em log com método e caminho; violações de regra são registradas como aviso.                                            | Revisão de código                |
| RNF-15 | Segurança          | Respostas com cabeçalhos X-Content-Type-Options, X-Frame-Options, Referrer-Policy e Content-Security-Policy (exceto no Swagger); HSTS em respostas HTTPS. | Teste automatizado |
| RNF-16 | Integridade        | O banco impede agendamentos ativos sobrepostos do mesmo pet (restrição de exclusão no PostgreSQL), inclusive com requisições simultâneas; o schema é versionado por migrations. | Teste manual em PostgreSQL |
| RNF-17 | Desempenho         | As listagens aceitam paginação (page e pageSize) e informam o total no cabeçalho X-Total-Count.                                                          | Teste automatizado |

# 5. Regras de Negócio

| **ID** | **Regra**                                                                                                                                                                           | **Requisitos afetados** |
|--------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------|
| RN-01  | Todo pet pertence a exatamente um tutor.                                                                                                                                            | RF-04                   |
| RN-02  | Um agendamento só pode ser criado ou reagendado para data e hora futuras.                                                                                                           | RF-06, RF-08            |
| RN-03  | O término do agendamento é o início somado à duração do serviço escolhido.                                                                                                          | RF-06                   |
| RN-04  | Um pet não pode ter dois agendamentos ativos com horários sobrepostos. Horários colados (o fim de um é o início do outro) são permitidos, e agendamento cancelado libera o horário. | RF-08                   |
| RN-05  | Serviço inativo não pode ser agendado.                                                                                                                                              | RF-09                   |
| RN-06  | Somente agendamentos com status Scheduled podem ser alterados, cancelados ou concluídos.                                                                                            | RF-06, RF-07            |
| RN-07  | Não é permitido excluir tutor que tenha pets, pet que tenha agendamentos nem serviço que tenha agendamentos (o serviço pode ser desativado).                                        | RF-10                   |
| RN-08  | O primeiro usuário cadastrado é Admin; os demais são Attendant e só podem ser criados por um Admin.                                                                                                                     | RF-01, RF-11            |
| RN-09  | Somente o Admin pode excluir registros e criar, alterar ou excluir serviços.                                                                                                        | RF-02, RF-05, RF-11     |
| RN-10  | A data de nascimento do pet não pode estar no futuro.                                                                                                                               | RF-04                   |
| RN-11  | O e-mail do usuário é único, sem diferenciar maiúsculas de minúsculas.                                                                                                              | RF-01                   |

# 6. Modelos e Diagramas

## 6.1 Diagrama de contexto

<img src="img/media/f30a90438130c16de15b2bc2c1879fb62fa7b134.png" title="Figura 1" style="width:6.25in;height:1.14881in" alt="Diagrama de contexto do Pawfect Care" />

*Figura 1 – Diagrama de contexto do Pawfect Care*

## 6.2 Diagrama de casos de uso

<img src="img/media/a177a96f286d7e8030aa3c1f1c691f79c29692ff.png" title="Figura 2" style="width:3.4375in;height:5.12784in" alt="Diagrama de casos de uso" />

*Figura 2 – Diagrama de casos de uso*

| **ID** | **Caso de uso**                 | **Ator**         | **Requisitos**      |
|--------|---------------------------------|------------------|---------------------|
| UC-01  | Cadastrar o primeiro Admin      | Visitante        | RF-01               |
| UC-02  | Fazer login                     | Visitante        | RF-02, RF-13        |
| UC-03  | Gerenciar tutores               | Atendente, Admin | RF-03, RF-10        |
| UC-04  | Gerenciar pets                  | Atendente, Admin | RF-04, RF-10        |
| UC-05  | Consultar serviços              | Atendente, Admin | RF-05               |
| UC-06  | Agendar serviço                 | Atendente, Admin | RF-06, RF-08, RF-09 |
| UC-07  | Cancelar / concluir atendimento | Atendente, Admin | RF-07               |
| UC-08  | Gerenciar catálogo de serviços  | Admin            | RF-05, RF-11        |
| UC-09  | Excluir registros               | Admin            | RF-10, RF-11        |
| UC-10  | Criar atendentes                | Admin            | RF-01, RF-14        |

## 6.3 Fluxo do processo de agendamento

<img src="img/media/2a7739d29161b7ecb5b2d9b45aa5815d8d857258.png" title="Figura 3" style="width:4.89583in;height:3.41667in" alt="Fluxo de validação ao criar um agendamento" />

*Figura 3 – Fluxo de validação ao criar um agendamento*

## 6.4 Modelo de dados (entidade-relacionamento)

<img src="img/media/b0099fd9756353e646a403bb7c82114e24530322.png" title="Figura 4" style="width:5.83333in;height:3.01042in" alt="Diagrama entidade-relacionamento do banco de dados" />

*Figura 4 – Diagrama entidade-relacionamento do banco de dados*

# 7. Critérios de Aceitação

Cada critério descreve, no formato Dado / Quando / Então, como verificar se o requisito foi implementado corretamente e indica o teste que o comprova. O critério é aceito quando o resultado observado é igual ao esperado.

| **ID** | **Requisitos**      | **Cenário**                                                                                                                                                                                                          | **Verificação**                                                                                                    |
|--------|---------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| CA-01  | RF-01, RN-08, RN-11 | Dado que não existe usuário, quando um cadastro válido é enviado, então o sistema responde 201 e o usuário recebe o perfil Admin. Quando o mesmo e-mail (mesmo em maiúsculas) é enviado de novo, então responde 409. | Automático: Register\_​FirstUserIsAdmin\_​SecondIsAttendant; Register\_​DuplicateEmail\_​ThrowsConflict                |
| CA-02  | RF-02               | Dado um usuário cadastrado, quando faz login com e-mail e senha corretos, então recebe 200 e um token. Quando a senha está errada ou o e-mail não existe, então recebe 401 com a mesma mensagem genérica.            | Automático: Login\_​WithValidCredentials\_​ReturnsToken; Login\_​WithWrongPassword\_​...; Login\_​WithUnknownEmail\_​... |
| CA-03  | RF-02, RNF-02       | Dado que a requisição não tem token, quando chama GET /api/tutors, então recebe 401.                                                                                                                                 | Automático: ProtectedEndpoints\_​WithoutToken\_​Return401 |
| CA-04  | RF-03               | Dado um usuário logado, quando cria, consulta, altera e exclui um tutor sem pets, então cada operação é concluída e o tutor excluído passa a retornar 404.                                                           | Automático: Tutor\_​CreateReadUpdateDelete\_​WorksEndToEnd                                                           |
| CA-05  | RF-03, RF-10, RN-07 | Dado um tutor com pets, quando se tenta excluí-lo, então responde 409 e o tutor permanece.                                                                                                                           | Automático: Tutor\_​Delete\_​WithPets\_​ThrowsConflict                                                                |
| CA-06  | RF-04, RN-01, RN-10 | Quando se cria um pet com tutor inexistente, então responde 404. Quando a data de nascimento está no futuro, então responde 422.                                                                                     | Automático: Pet\_​Create\_​WithUnknownTutor\_​...; Pet\_​Create\_​WithFutureBirthDate\_​...                              |
| CA-07  | RF-04, RF-10, RN-07 | Dado um pet com agendamento, quando se tenta excluí-lo, então responde 409.                                                                                                                                          | Automático: Pet\_​Delete\_​WithAppointments\_​ThrowsConflict                                                          |
| CA-08  | RF-05, RF-11, RN-09 | Dado um usuário Attendant, quando tenta criar um serviço, então recebe 403. Dado um Admin, quando cria o serviço, então recebe 201.                                                                                  | Automático: Attendant\_​CannotCreateService\_​Gets403; Admin\_​CanCreateService\_​Gets201 |
| CA-09  | RF-05, RF-10, RN-07 | Dado um serviço com agendamentos, quando o Admin tenta excluí-lo, então responde 409.                                                                                                                                | Automático: ServiceItem\_​Delete\_​WithAppointments\_​ThrowsConflict                                                  |
| CA-10  | RF-06, RN-03        | Quando se agenda um serviço de 60 minutos às 14:00, então responde 201, o status é Scheduled e o término é 15:00.                                                                                                    | Automático: Schedule\_​ValidSlot\_​CalculatesEndAndStartsAsScheduled                                                 |
| CA-11  | RF-08, RN-02        | Quando se tenta agendar para um horário passado, então responde 422.                                                                                                                                                 | Automático: Schedule\_​InThePast\_​ThrowsBusinessRule                                                                |
| CA-12  | RF-08, RN-04        | Dado um pet com atendimento das 14:00 às 15:00, quando se agenda às 14:30, então responde 409. Quando se agenda às 15:00, então responde 201.                                                                        | Automático: Schedule\_​OverlappingSlotForSamePet\_​...; Schedule\_​BackToBackSlot\_​IsAllowed                          |
| CA-13  | RF-09, RN-05        | Dado um serviço inativo, quando se tenta agendá-lo, então responde 422.                                                                                                                                              | Automático: Schedule\_​WithInactiveService\_​ThrowsBusinessRule                                                      |
| CA-14  | RF-07, RN-06, RN-04 | Quando um agendamento Scheduled é cancelado, então o status vira Cancelled e o horário fica livre. Quando é cancelado de novo, então responde 422.                                                                   | Automático: Cancel\_​ChangesStatus\_​AndFreesTheSlot; Cancel\_​Twice\_​ThrowsBusinessRule                              |
| CA-15  | RF-06               | Quando um agendamento é reagendado para um horário que sobrepõe ele mesmo, então a alteração é aceita.                                                                                                               | Automático: Reschedule\_​MovesAppointment\_​AndIgnoresItself                                                         |
| CA-16  | RF-11, RN-09        | Dado um usuário Attendant, quando tenta excluir um tutor, pet ou agendamento, então recebe 403.                                                                                                                      | Automático: Attendant\_​CannotDeleteTutor\_​ButAdminCan |
| CA-17  | RF-12               | Quando se acessa /swagger, então todos os endpoints aparecem documentados e o botão Authorize permite informar o token.                                                                                              | Manual                                                                                                             |
| CA-18  | RF-13               | Quando se informa login válido na tela web, então o painel é exibido com o nome e o perfil. Quando a senha está errada, então aparece mensagem de erro. Ao clicar em Sair, então a tela de login volta.              | Manual                                                                                                             |
| CA-19  | RNF-01              | Dado o mesmo texto de senha, quando o hash é gerado duas vezes, então os resultados são diferentes e não contêm a senha.                                                                                             | Automático: Hash\_​SamePasswordTwice\_​ProducesDifferentHashes\_​...                                                  |
| CA-20  | RNF-03              | Quando mais de 10 tentativas de login são feitas em um minuto, então as seguintes recebem 429.                                                                                                                       | Automático: Login\_​AfterTenAttemptsInAMinute\_​Returns429 |
| CA-21  | RNF-06, RNF-07      | Quando se executa dotnet test, então os 69 testes passam. Quando se executa docker compose up --build, então a API responde em http://localhost:8080 e o banco está ativo.                                           | Automático e manual                                                                                                |
| CA-22  | RF-01, RF-14, RN-08 | Dado que já existe usuário, quando se tenta cadastrar sem token, então responde 401; como Attendant, 403; como Admin, 201 e o novo usuário é Attendant. Antes de qualquer usuário, o cadastro público está aberto e o primeiro vira Admin. | Automático: Register\_​AfterFirstUser\_​WithoutToken\_​Returns401; Register\_​AsAttendant\_​Returns403; Register\_​AsAdmin\_​CreatesAttendant; EmptySystem\_​RegistrationIsOpen\_​... |
| CA-23  | RNF-17              | Quando se pede /api/tutors?page=1&pageSize=2, então vêm 2 itens e o total em X-Total-Count; pageSize 0 ou 101 responde 400. | Automático: List\_​WithPaging\_​...; List\_​WithInvalidPaging\_​Returns400 |

## 7.1 Critérios gerais de aceite do sistema

- O projeto compila sem erros (dotnet build).

- Todos os 69 testes automatizados passam (dotnet test).

- O comando docker compose up --build sobe a API e o banco PostgreSQL.

- A tela de login e o Swagger abrem no navegador e permitem executar o fluxo completo: cadastro, login, criação de tutor, pet e agendamento.

- Todos os requisitos funcionais Essenciais (RF-01 a RF-08, RF-10 a RF-13) têm ao menos um critério de aceitação aprovado.
