
# System Architecture

## 1. Layered Architecture

```mermaid
flowchart TD
    A[HTTP Routes] --> B[Application Services]
    B --> C[Domain Rules]
    B --> D[Repositories]
    D --> E[(SQLite Database)]
    B --> F[External Services]
```

### Layer Responsibilities

- **HTTP Layer:** Handles requests, responses, routing and input translation. It must not contain business rules or access the database directly.
- **Services Layer:** Coordinates application workflows using domain rules and repositories. It must not handle HTTP requests directly.
- **Domain Layer:** Contains pure business rules and validation. It must not depend on HTTP, databases or external services.
- **Repository Layer:** Handles data persistence and retrieval. It must not make application-level decisions.
- **External Services Layer:** Integrates external systems such as the mock payment gateway.

## 2. Data Model

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    EVENTS ||--|{ TICKET_TIERS : contains
    EVENTS ||--o{ BOOKINGS : receives
    TICKET_TIERS ||--o{ BOOKINGS : purchased_for

    USERS {
        string id PK
        string email
        string role
    }

    EVENTS {
        string id PK
        string title
        string venue
        datetime date
        string status
    }

    TICKET_TIERS {
        string id PK
        string event_id FK
        string name
        int price
        int capacity
        int sold
    }

    BOOKINGS {
        string id PK
        string user_id FK
        string event_id FK
        string ticket_tier_id FK
        int quantity
        int total_amount
        string status
    }
```

## 3. Booking Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> paid
    pending --> cancelled
    paid --> checked_in
    paid --> refunded
    paid --> cancelled
    cancelled --> [*]
    refunded --> [*]
    checked_in --> [*]
```

### Booking State Rules

- `pending` can transition to `paid` or `cancelled`.
- `paid` can transition to `checked_in`, `refunded` or `cancelled`.
- `cancelled`, `refunded` and `checked_in` are final states.
- Any transition not explicitly allowed must be rejected.
