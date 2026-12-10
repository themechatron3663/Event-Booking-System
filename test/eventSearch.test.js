import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterEvents, sortEvents, searchEvents } from '../src/domain/eventSearch.js';
import { DomainError, ErrorCodes } from '../src/domain/errors.js';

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

test('filterEvents: maxPriceCents includes events at or under the limit', () => {
  const result = filterEvents(events, { maxPriceCents: 500000 });
  assert.deepEqual(result.map(e => e.id), ['e1', 'e3']);
});

test('filterEvents: events with no tiers are left out of price filters only', () => {
  const noTier = { id: 'e4', title: 'Mystery Event', venue: 'TBA', city: 'Lagos',
    date: '2026-12-20T10:00:00', cheapestPriceCents: null, seatsLeft: 0 };
  const withNoTier = [...events, noTier];

  const priced = filterEvents(withNoTier, { maxPriceCents: 1000000 });
  assert.deepEqual(priced.map(e => e.id), ['e1', 'e2', 'e3']);

  const unpriced = filterEvents(withNoTier, {});
  assert.deepEqual(unpriced.map(e => e.id), ['e1', 'e2', 'e3', 'e4']);
});

test('filterEvents: a date-only "to" includes the whole day', () => {
  const result = filterEvents(events, { to: '2026-12-05' });
  assert.deepEqual(result.map(e => e.id), ['e1', 'e2']);
});

test('filterEvents: "from" is inclusive', () => {
  const result = filterEvents(events, { from: '2026-12-12' });
  assert.deepEqual(result.map(e => e.id), ['e3']);
});

function isValidationError(error) {
  return error instanceof DomainError && error.code === ErrorCodes.VALIDATION;
}

test('filterEvents: a bad "from" or "to" date is rejected with VALIDATION', () => {
  assert.throws(() => filterEvents(events, { from: 'not-a-date' }), isValidationError);
  assert.throws(() => filterEvents(events, { to: '2026-13-45' }), isValidationError);
});

test('filterEvents: a price that is not a whole number is rejected with VALIDATION', () => {
  assert.throws(() => filterEvents(events, { maxPriceCents: 12.5 }), isValidationError);
  assert.throws(() => filterEvents(events, { maxPriceCents: 'abc' }), isValidationError);
});

const noTier = { id: 'e4', title: 'Mystery Event', venue: 'TBA', city: 'Lagos',
  date: '2026-12-20T10:00:00', cheapestPriceCents: null, seatsLeft: 0 };

test('filterEvents: onlyAvailable hides sold-out events', () => {
  assert.deepEqual(filterEvents(events, { onlyAvailable: true }).map(e => e.id), ['e1', 'e2']);
});

test('sortEvents: by date, earliest first', () => {
  assert.deepEqual(sortEvents([events[2], events[1], events[0]], 'date').map(e => e.id), ['e1', 'e2', 'e3']);
});

test('sortEvents: by price, cheapest first, no price last', () => {
  assert.deepEqual(sortEvents([...events, noTier], 'price').map(e => e.id), ['e3', 'e1', 'e2', 'e4']);
});

test('sortEvents: by availability, most seats first', () => {
  assert.deepEqual(sortEvents([events[2], events[1], events[0]], 'availability').map(e => e.id), ['e1', 'e2', 'e3']);
});

test('sortEvents: ties are broken by title, then id', () => {
  const same = { date: '2026-12-05T17:00:00', venue: 'V', city: 'Lagos', cheapestPriceCents: 100, seatsLeft: 5 };
  const list = [
    { ...same, id: 'z', title: 'Beta' },
    { ...same, id: 'b', title: 'Alpha' },
    { ...same, id: 'a', title: 'Alpha' },
  ];
  for (const by of ['date', 'price', 'availability']) {
    assert.deepEqual(sortEvents(list, by).map(e => e.id), ['a', 'b', 'z']);
  }
});

test('sortEvents: an unknown sort option is rejected with VALIDATION', () => {
  assert.throws(() => sortEvents(events, 'popularity'), isValidationError);
});

test('filtering and sorting never change the original list', () => {
  const frozen = Object.freeze(events.map(e => Object.freeze({ ...e })));
  const before = structuredClone(events);
  filterEvents(frozen, { city: 'lagos', maxPriceCents: 900000 });
  sortEvents(frozen, 'price');
  searchEvents(frozen, { q: 'lagos' }, 'availability');
  assert.deepEqual(events, before);
});

test('searchEvents: filters first, then sorts', () => {
  assert.deepEqual(searchEvents(events, { city: 'lagos' }, 'price').map(e => e.id), ['e3', 'e1']);
});

test('searchEvents: max price leaves out events with no tiers, then sorts by price', () => {
  assert.deepEqual(
    searchEvents([...events, noTier], { maxPriceCents: 1000000 }, 'price').map(e => e.id),
    ['e3', 'e1', 'e2']
  );
});

test('searchEvents: an empty list gives an empty list', () => {
  assert.deepEqual(searchEvents([], {}, 'date'), []);
});