import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DomainError, ErrorCodes } from '../src/domain/errors.js';
import {
  createStore, createEvent, addTier,
  publishEvent, unpublishEvent, listEventSummaries,
} from '../src/domain/inventory.js';

const isCode = (code) => (e) => e instanceof DomainError && e.code === code;

const validEvent = {
  title: 'Lagos Tech Meetup', city: 'Lagos', venue: 'Yaba Hub', date: '2026-12-05T17:00:00',
};

test('S02: a valid event is saved as a draft with a new id', () => {
  const store = createStore();
  const event = createEvent(store, validEvent);
  assert.ok(event.id);
  assert.equal(event.status, 'DRAFT');
  assert.equal(store.events.get(event.id), event);
});

test('S02: a missing title or city, or a bad date, is rejected and nothing is saved', () => {
  const store = createStore();
  assert.throws(() => createEvent(store, { ...validEvent, title: '' }), isCode(ErrorCodes.VALIDATION));
  assert.throws(() => createEvent(store, { ...validEvent, city: undefined }), isCode(ErrorCodes.VALIDATION));
  assert.throws(() => createEvent(store, { ...validEvent, date: 'not-a-date' }), isCode(ErrorCodes.VALIDATION));
  assert.equal(store.events.size, 0);
});

function eventWithTier(store) {
  const event = createEvent(store, validEvent);
  addTier(store, event.id, { name: 'General', priceCents: 500000, capacity: 100 });
  return event;
}

test('S04: publishing a draft with a tier makes it public', () => {
  const store = createStore();
  const event = eventWithTier(store);
  publishEvent(store, event.id);
  assert.equal(event.status, 'PUBLISHED');
  assert.deepEqual(listEventSummaries(store).map(s => s.id), [event.id]);
});

test('S04: publishing an event with no tiers is rejected and it stays a draft', () => {
  const store = createStore();
  const event = createEvent(store, validEvent);
  assert.throws(() => publishEvent(store, event.id), isCode(ErrorCodes.INVALID_STATE));
  assert.equal(event.status, 'DRAFT');
});

test('S04: unpublishing returns the event to draft and hides it', () => {
  const store = createStore();
  const event = eventWithTier(store);
  publishEvent(store, event.id);
  unpublishEvent(store, event.id);
  assert.equal(event.status, 'DRAFT');
  assert.deepEqual(listEventSummaries(store), []);
});

test('S04: an unknown event id is rejected with NOT_FOUND', () => {
  const store = createStore();
  assert.throws(() => publishEvent(store, 'nope'), isCode(ErrorCodes.NOT_FOUND));
  assert.throws(() => unpublishEvent(store, 'nope'), isCode(ErrorCodes.NOT_FOUND));
});

test('listEventSummaries: gives cheapest price and seats left, and can include drafts', () => {
  const store = createStore();
  const event = eventWithTier(store);
  addTier(store, event.id, { name: 'VIP', priceCents: 900000, capacity: 10 });
  const [summary] = listEventSummaries(store, { publishedOnly: false });
  assert.deepEqual(summary, {
    id: event.id, title: 'Lagos Tech Meetup', venue: 'Yaba Hub', city: 'Lagos',
    date: '2026-12-05T17:00:00', cheapestPriceCents: 500000, seatsLeft: 110,
  });
  assert.deepEqual(listEventSummaries(store), []);
});