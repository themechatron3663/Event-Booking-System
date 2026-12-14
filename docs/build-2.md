- **Given** a draft event with at least one ticket tier
  **When** the organizer publishes it
  **Then** the event becomes published and appears on the public list.
- **Given** a draft event with no ticket tiers
  **When** the organizer publishes it
  **Then** the request is rejected with `INVALID_STATE` and the event stays a draft.
- **Given** a published event
  **When** the organizer unpublishes it
  **Then** the event goes back to draft and disappears from the public list.

  ## Build 2, S03 and S06 tests

**Prompt:** Asked the AI to finish S06 (pending booking status) and write tests for S03 and S06.

**What came back:** It changed the status to PENDING and wrote 8 tests in test/booking.test.js. It first told me to look for S06 criteria in docs/build-2.md, but they were not in that file.

**What was wrong or changed:** The spec search found nothing, so I had to work from the code instead. The AI also assumed S03 covers booking rules (capacity and validation), which I could not check against written criteria.