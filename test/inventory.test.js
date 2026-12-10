import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DomainError, ErrorCodes } from '../src/domain/errors.js';
import { createStore, createEvent } from '../src/domain/inventory.js';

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