import { randomUUID } from 'node:crypto';
import { searchEvents } from '../domain/eventSearch.js';

export class EventService {
  constructor(repository) {
    this.repository = repository;
  }

  async createEvent(input) {
    const { title, description = '', city, venue, date } = input;

    if (
      typeof title !== 'string' || !title.trim() ||
      typeof city !== 'string' || !city.trim() ||
      typeof venue !== 'string' || !venue.trim() ||
      typeof date !== 'string' ||
      Number.isNaN(Date.parse(date))
    ) {
      throw Object.assign(new Error('Valid title, city, venue and date are required'), {
        code: 'VALIDATION_ERROR'
      });
    }

    const event = {
      id: randomUUID(),
      title: title.trim(),
      description,
      city: city.trim(),
      venue: venue.trim(),
      date,
      status: 'draft',
      cheapestPriceCents: null,
      seatsLeft: 0,
      createdAt: new Date().toISOString()
    };

    return this.repository.saveEvent(event);
  }

  async addTier(eventId, input) {
    const event = await this.repository.getEvent(eventId);

    if (!event) {
      throw Object.assign(new Error('Event not found'), { code: 'NOT_FOUND' });
    }

    if (event.status !== 'draft') {
      throw Object.assign(new Error('Only draft events can receive ticket tiers'), {
        code: 'INVALID_TRANSITION'
      });
    }

    const { name, priceCents, quantity } = input;

    if (
      typeof name !== 'string' || !name.trim() ||
      !Number.isSafeInteger(priceCents) || priceCents < 0 ||
      !Number.isSafeInteger(quantity) || quantity < 1
    ) {
      throw Object.assign(new Error('Valid name, priceCents and positive quantity are required'), {
        code: 'VALIDATION_ERROR'
      });
    }

    const tiers = await this.repository.listTiers(eventId);

    const tier = {
      id: randomUUID(),
      eventId,
      name: name.trim(),
      priceCents,
      quantity,
      available: quantity
    };

    await this.repository.saveTier(tier);

    event.cheapestPriceCents = Math.min(
      ...tiers.map(item => item.priceCents),
      priceCents
    );

    event.seatsLeft += quantity;

    await this.repository.saveEvent(event);

    return tier;
  }

  async publishEvent(eventId) {
    const event = await this.repository.getEvent(eventId);

    if (!event) {
      throw Object.assign(new Error('Event not found'), { code: 'NOT_FOUND' });
    }

    const tiers = await this.repository.listTiers(eventId);

    if (tiers.length === 0) {
      throw Object.assign(new Error('Add at least one ticket tier before publishing'), {
        code: 'VALIDATION_ERROR'
      });
    }

    if (event.status !== 'draft') {
      throw Object.assign(new Error('Event is not in draft status'), {
        code: 'INVALID_TRANSITION'
      });
    }

    event.status = 'published';
    event.publishedAt = new Date().toISOString();

    return this.repository.saveEvent(event);
  }

  async listEvents(criteria = {}) {
    const events = await this.repository.listEvents();

    const published = events.filter(event => event.status === 'published');

    return searchEvents(
      published,
      criteria,
      criteria.sortBy ?? 'date'
    );
  }
}
