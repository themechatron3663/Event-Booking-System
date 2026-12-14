# AI log

Mistakes the AI made, how I caught them, and how they were fixed.

## Build 2: wrong branch instruction

- **What the AI said:** To commit the merge sort, it told me to run `git checkout main` and `git pull` before creating the `build-2` branch.
- **What was wrong:** My `git status` already showed I was on `build-2`. The instruction moved me to `main`, and the commit landed there instead of on the feature branch.
- **How I caught it:** `git checkout -b build-2` said the branch already existed, and the commit output showed `[main 00abf9c]`.
- **Fix:** Switched to `build-2`, cherry-picked the commit (`00abf9c` to `138b1a5`), and reset local `main` to `origin/main`. Nothing was pushed.
- **Lesson:** Read the current branch in `git status` before following any instruction that changes branches.
## Build 2: wrong file name for the merge sort

- **What the AI said:** To create `src/domain/mergeSort.js` and `test/mergeSort.test.js`.
- **What was wrong:** `docs/build-2.md` specifies `src/domain/sorting.js`. The AI chose a name before the spec was read.
- **Fix:** Renamed both files with `git mv` and updated the import in the test.
- **Lesson:** Read the build spec for file names before creating files.
## Build 4 — REST API Implementation

### AI assistance
AI assistance was used to support the implementation of the in-memory repository, event and booking services, mock payment gateway, HTTP endpoints, OpenAPI documentation and integration testing.

### Development and debugging
- Implemented event creation, ticket tier creation and event publishing.
- Implemented booking creation, payment and cancellation endpoints.
- Added ownership checks and booking state-transition validation.
- Added an HTTP integration test for the event-to-booking lifecycle.
- Debugged a failing integration test caused by the API response being nested under a data property. Corrected the test response handling.
- Verified that the integration test passed after the correction.

### Testing
The existing automated test suite and the new Build 4 integration test were executed using Node.js built-in test runner. Final full-suite results must be taken from the latest npm test execution.

### Limitations
The repository is in-memory and the payment gateway is a mock implementation. Further validation of currency units and API documentation routes remains necessary.

# AI DEVELOPMENT LOG — BUILD 4

## Build 4: Event-to-Booking API Lifecycle

### AI Assistance
AI was used to support the implementation and review of the event-to-booking API lifecycle.

### Main Development Tasks
- Connected event management to the booking workflow.
- Implemented and tested the HTTP API lifecycle.
- Reviewed event creation, ticket tiers, publishing and booking operations.
- Tested booking validation, inventory handling and booking references.

### Verification
- Ran the automated Node.js test suite.
- Build 4 API lifecycle integration test passed.
- Existing tests passed: 68 tests, 0 failures.

### Developer Review
The implementation was tested against the project requirements. AI-generated suggestions were reviewed and integrated into the project rather than accepted without verification.

---

# AI DEVELOPMENT LOG — BUILD 5

## Build 5: SQLite Persistence and Atomic Inventory Management

### AI Assistance
AI assisted with the database architecture, SQLite repository implementation, persistence integration and concurrency testing.

### Main Development Tasks
- Implemented the SQLite database schema.
- Added database connection and initialization logic.
- Implemented the SQLite repository.
- Integrated persistent storage into the production server.
- Implemented atomic ticket inventory reservation.
- Added SOLD_OUT error handling with HTTP 409.
- Created database seed and overselling demonstration scripts.
- Added an automated concurrency regression test.

### Important Technical Review
The ticket-tier repository was adjusted to map the existing service's quantity field to the database capacity field.

The SOLD_OUT error was also added to the HTTP error mapping to ensure that unavailable inventory returns HTTP 409 Conflict.

### Verification Results
- Automated test suite: 69 passed, 0 failed.
- Overselling demonstration: 50 booking attempts.
- Successful bookings: 1.
- SOLD_OUT rejections: 49.
- Tickets sold: 1.
- Tickets remaining: 0.
- Database seed script: successful.

### Developer Review
The SQLite implementation and concurrency protection were verified using automated tests. The final-ticket test confirms that inventory cannot be oversold through competing booking attempts.

