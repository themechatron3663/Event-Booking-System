import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterEvents } from '../src/domain/eventSearch.js';

const events = [
  { id: 'e1', title: 'Lagos Tech Meetup', venue: 'Yaba Hub', city: 'Lagos',
    date: '2026-12-05T17:00:00', cheapestPriceCents: 500000, seatsLeft: 40 },
  { id: 'e2', title: 'Abuja Jazz Night', venue: 'Jabi Lake', city: 'Abuja',
    date: '2026-12-05T20:00:00', cheapestPriceCents: 1000000, seatsLeft: 10 },
  { id: 'e3', title: 'Lagos Food Fair', venue: 'Eko Park', city: 'Lagos',
    date: '2026-12-12T12:00:00', cheapestPriceCents: 200000, seatsLeft: 0 },
];

test('filterEvents: city matches whatever the capital letters', () => {
  const result = filterEvents(events, { city: 'lagos' });
  assert.deepEqual(result.map(e => e.id), ['e1', 'e3']);
});

test('filterEvents: text search matches the title, ignoring case', () => {
  const result = filterEvents(events, { q: 'JAZZ' });
  assert.deepEqual(result.map(e => e.id), ['e2']);
});

test('filterEvents: text search also matches the venue', () => {
  const result = filterEvents(events, { q: 'eko' });
  assert.deepEqual(result.map(e => e.id), ['e3']);
});