# Build 4 — In-Memory REST API

## Objective
Extend the Event Booking System with an HTTP REST API using Node.js ES modules and an in-memory repository.

## Architecture
- HTTP layer: handles incoming requests and responses.
- Service layer: implements event and booking operations.
- Repository layer: stores events, tiers and bookings in memory.
- Domain layer: validates booking state transitions.
- Payment gateway: simulates payment processing.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/events | Create event |
| POST | /api/events/:id/tiers | Add ticket tier |
| POST | /api/events/:id/publish | Publish event |
| GET | /api/events | Search published events |
| POST | /api/bookings | Create booking |
| POST | /api/bookings/:reference/pay | Pay for booking |
| POST | /api/bookings/:reference/cancel | Cancel booking |
| GET | /openapi.json | OpenAPI specification |
| GET | /docs | API documentation |

## Booking Lifecycle
New bookings begin as pending. Successful mock payments change the status to paid. Declined payments leave bookings pending. Ownership checks restrict payment and cancellation to the booking owner.

## Testing
Run the automated test suite:

    npm test

The suite includes existing domain tests and a Build 4 HTTP integration test.

## Limitations
- Data is stored in memory and is lost when the server restarts.
- The payment gateway is simulated.
- Authentication is represented by the x-user-id request header.

## Future Work
Database persistence, real payment integration, authentication and expanded API documentation.
