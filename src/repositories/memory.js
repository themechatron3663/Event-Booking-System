function copy(value) {
  return value === undefined ? undefined : structuredClone(value);
}

export class MemoryRepository {
  constructor() {
    this.events = new Map();
    this.tiers = new Map();
    this.bookings = new Map();
  }

  async saveEvent(event) {
    this.events.set(event.id, copy(event));
    return copy(event);
  }

  async getEvent(id) {
    return copy(this.events.get(id));
  }

  async listEvents() {
    return [...this.events.values()].map(copy);
  }

  async saveTier(tier) {
    this.tiers.set(tier.id, copy(tier));
    return copy(tier);
  }

  async getTier(id) {
    return copy(this.tiers.get(id));
  }

  async listTiers(eventId) {
    return [...this.tiers.values()]
      .filter(tier => tier.eventId === eventId)
      .map(copy);
  }

  async saveBooking(booking) {
    this.bookings.set(booking.reference, copy(booking));
    return copy(booking);
  }

  async getBooking(reference) {
    return copy(this.bookings.get(reference));
  }

  async listBookings() {
    return [...this.bookings.values()].map(copy);
  }

  async clear() {
    this.events.clear();
    this.tiers.clear();
    this.bookings.clear();
  }
}
