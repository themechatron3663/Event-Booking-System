## Build 3 — Architecture, State Machine and HTTP Server

### 1. What I asked AI

I asked AI to help implement the Build 3 requirements:

- Document the layered architecture.
- Design the booking lifecycle state machine.
- Implement a lightweight HTTP router.
- Build an HTTP server using Node.js built-in modules.
- Handle health checks, unknown API routes, invalid JSON and static files.
- Write automated tests using `node:test`.

### 2. What AI returned

AI helped implement:

- `docs/architecture.md`
- `src/domain/bookingStateMachine.js`
- `src/http/router.js`
- `src/http/app.js`
- `src/config.js`
- `src/server.js`
- Automated tests for the state machine, router and HTTP application.

### 3. Mistakes and corrections

**Mistake 1: Incorrect request-body parsing order**

During testing, malformed JSON was not being handled correctly when the requested API route did not exist.

Correction: I moved request-body parsing before route matching so invalid JSON is rejected with HTTP 400 before the application attempts to resolve the route.

**Mistake 2: Package configuration**

I encountered problems while editing the `package.json` scripts section, including incorrect placement and a missing comma.

Correction: I corrected the scripts structure and ensured the existing scripts were preserved alongside the new `start` command.

**Mistake 3: Understanding the HTTP server**

Initially, I needed clarification about why Build 3 required a server when the project already had working domain logic.

Correction: I learned that the HTTP server provides the communication layer through which external clients will interact with the application's functionality.

### 4. What I learned

- The difference between domain logic, application services and HTTP handling.
- How HTTP requests and responses work.
- How a router matches HTTP methods and URL paths.
- How dynamic route parameters work.
- How a booking state machine controls valid and invalid transitions.
- How to return consistent JSON error responses.
- How to test an actual HTTP server using Node's built-in test runner.
- How automated tests help identify integration problems.

### 5. Testing and verification

The complete automated test suite passed:

- Total tests: 67
- Passed: 67
- Failed: 0

The HTTP server also started successfully, and the `/health` endpoint returned the expected response.

### 6. Files changed

- `docs/architecture.md`
- `src/domain/bookingStateMachine.js`
- `src/http/router.js`
- `src/http/app.js`
- `src/config.js`
- `src/server.js`
- `package.json`
- `test/bookingStateMachine.test.js`
- `test/router.test.js`
- `test/app.test.js`

### 7. Reflection

Build 3 helped me understand that developing an application is not just about writing functions that work independently. Those functions must be organised into layers that communicate correctly.

I also learned the importance of testing the complete application flow rather than assuming that individually working components will automatically integrate correctly.