- **Given** a draft event with at least one ticket tier
  **When** the organizer publishes it
  **Then** the event becomes published and appears on the public list.
- **Given** a draft event with no ticket tiers
  **When** the organizer publishes it
  **Then** the request is rejected with `INVALID_STATE` and the event stays a draft.
- **Given** a published event
  **When** the organizer unpublishes it
  **Then** the event goes back to draft and disappears from the public list.