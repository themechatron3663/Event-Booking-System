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
