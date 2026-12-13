# Diagramas
Os diagramas estão em **Mermaid** (renderizam automaticamente no GitHub). Para o documento de evidências, abra o código em https://mermaid.live e exporte como PNG/SVG.

## 1. Diagrama de casos de uso
```mermaid
flowchart LR
    V([Visitante])
    A([Atendente])
    D([Admin])
    A -. herda .-> V
    D -. herda .-> A

    subgraph Sistema[Pawfect Care]
        UC1((Cadastrar primeiro Admin))
        UC2((Fazer login))
        UC3((Gerenciar tutores))
        UC4((Gerenciar pets))
        UC5((Consultar serviços))
        UC6((Agendar serviço))
        UC7((Cancelar / concluir))
        UC8((Gerenciar catálogo de serviços))
        UC9((Excluir registros))
        UC10((Criar atendentes))
    end

    V --> UC1
    V --> UC2
    A --> UC3
    A --> UC4
    A --> UC5
    A --> UC6
    A --> UC7
    D --> UC8
    D --> UC9
    D --> UC10
```

## 2. Diagrama de classes (domínio)
```mermaid
classDiagram
    class BaseEntity {
        +Guid Id
        +DateTime CreatedAtUtc
    }
    class User {
        +string Name
        +string Email
        +string PasswordHash
        +UserRole Role
    }
    class Tutor {
        +string Name
        +string Phone
        +string? Email
    }
    class Pet {
        +string Name
        +PetSpecies Species
        +string? Breed
        +DateOnly? BirthDate
    }
    class ServiceItem {
        +string Name
        +string? Description
        +decimal Price
        +int DurationMinutes
        +bool Active
    }
    class Appointment {
        +DateTime ScheduledAtUtc
        +DateTime EndsAtUtc
        +AppointmentStatus Status
        +string? Notes
        +Cancel()
        +Complete()
        +EnsureScheduled(action)
    }
    BaseEntity <|-- User
    BaseEntity <|-- Tutor
    BaseEntity <|-- Pet
    BaseEntity <|-- ServiceItem
    BaseEntity <|-- Appointment
    Tutor "1" --> "0..*" Pet : possui
    Pet "1" --> "0..*" Appointment : tem
    ServiceItem "1" --> "0..*" Appointment : é executado em
```

## 3. Diagrama de camadas
```mermaid
flowchart TB
    API[PetShop.Api<br/>Controllers · Swagger · JWT · Erros]
    APP[PetShop.Application<br/>Services · DTOs · Interfaces]
    DOM[PetShop.Domain<br/>Entidades · Regras · Exceções]
    INF[PetShop.Infrastructure<br/>EF Core · Repositórios · Hash · JWT]
    DB[(PostgreSQL<br/>Docker)]
    API --> APP
    INF --> APP
    APP --> DOM
    API --> INF
    INF --> DB
```

## 4. Diagrama de entidade-relacionamento
```mermaid
erDiagram
    USERS {
        uuid Id PK
        varchar Name
        varchar Email UK
        varchar PasswordHash
        varchar Role
        timestamptz CreatedAtUtc
    }
    TUTORS {
        uuid Id PK
        varchar Name
        varchar Phone
        varchar Email
        timestamptz CreatedAtUtc
    }
    PETS {
        uuid Id PK
        varchar Name
        varchar Species
        varchar Breed
        date BirthDate
        uuid TutorId FK
        timestamptz CreatedAtUtc
    }
    SERVICE_ITEMS {
        uuid Id PK
        varchar Name
        varchar Description
        numeric Price
        int DurationMinutes
        bool Active
        timestamptz CreatedAtUtc
    }
    APPOINTMENTS {
        uuid Id PK
        uuid PetId FK
        uuid ServiceItemId FK
        timestamptz ScheduledAtUtc
        timestamptz EndsAtUtc
        varchar Status
        varchar Notes
        timestamptz CreatedAtUtc
    }
    TUTORS ||--o{ PETS : possui
    PETS ||--o{ APPOINTMENTS : tem
    SERVICE_ITEMS ||--o{ APPOINTMENTS : "é executado em"
```

## 5. Diagrama de sequência — Login
```mermaid
sequenceDiagram
    actor U as Usuário
    participant C as AuthController
    participant S as AuthService
    participant R as UserRepository
    participant H as PasswordHasher
    participant T as JwtTokenService
    U->>C: POST /api/auth/login {email, senha}
    C->>S: LoginAsync(request)
    S->>R: GetByEmailAsync(email)
    R-->>S: User
    S->>H: Verify(senha, hash)
    alt credenciais válidas
        H-->>S: true
        S->>T: Generate(user)
        T-->>S: token JWT
        S-->>C: AuthResponse
        C-->>U: 200 OK + token
    else inválidas
        H-->>S: false
        S-->>C: InvalidCredentialsException
        C-->>U: 401 Problem Details
    end
```

## 6. Diagrama de sequência — Agendar serviço
```mermaid
sequenceDiagram
    actor A as Atendente
    participant C as AppointmentsController
    participant S as AppointmentService
    participant P as PetRepository
    participant V as ServiceRepository
    participant R as AppointmentRepository
    A->>C: POST /api/appointments (JWT)
    C->>S: ScheduleAsync(request)
    S->>P: GetByIdAsync(petId)
    P-->>S: Pet (ou 404)
    S->>V: GetByIdAsync(serviceId)
    V-->>S: Serviço ativo (ou 404/422)
    S->>S: Valida data futura (RN-02)
    S->>R: HasConflictAsync(pet, início, fim)
    alt horário livre
        R-->>S: false
        S->>R: AddAsync + SaveChangesAsync
        S-->>C: AppointmentResponse
        C-->>A: 201 Created
    else conflito
        R-->>S: true
        S-->>C: ConflictException
        C-->>A: 409 Problem Details
    end
```
