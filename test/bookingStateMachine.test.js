
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canTransition,
  assertTransition,
  BOOKING_STATES,
} from '../src/domain/bookingStateMachine.js';

test('all required booking states exist', () => {
  assert.deepEqual(Object.values(BOOKING_STATES), [
    'pending',
    'paid',
    'cancelled',
    'refunded',
    'checked_in',
  ]);
});

const allowedTransitions = [
  ['pending', 'paid'],
  ['pending', 'cancelled'],
  ['paid', 'checked_in'],
  ['paid', 'refunded'],
  ['paid', 'cancelled'],
];

for (const [from, to] of allowedTransitions) {
  test(`allows ${from} -> ${to}`, () => {
    assert.equal(canTransition(from, to), true);
    assert.equal(assertTransition(from, to), true);
  });
}

const illegalTransitions = [
  ['pending', 'checked_in'],
  ['pending', 'refunded'],
  ['paid', 'pending'],
  ['cancelled', 'paid'],
  ['cancelled', 'refunded'],
  ['cancelled', 'checked_in'],
  ['refunded', 'paid'],
  ['refunded', 'cancelled'],
  ['refunded', 'checked_in'],
  ['checked_in', 'paid'],
  ['checked_in', 'refunded'],
  ['checked_in', 'cancelled'],
  ['pending', 'pending'],
  ['unknown', 'paid'],
];

for (const [from, to] of illegalTransitions) {
  test(`rejects ${from} -> ${to}`, () => {
    assert.equal(canTransition(from, to), false);

    assert.throws(
      () => assertTransition(from, to),
      (error) => error.code === 'INVALID_TRANSITION'
    );
  });
}
