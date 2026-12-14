
import { DomainError } from './errors.js';

export const BOOKING_STATES = Object.freeze({
  PENDING: 'pending',
  PAID: 'paid',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  CHECKED_IN: 'checked_in',
});

const transitions = Object.freeze({
  pending: ['paid', 'cancelled'],
  paid: ['checked_in', 'refunded', 'cancelled'],
  cancelled: [],
  refunded: [],
  checked_in: [],
});

/**
 * Checks whether a booking can move from one state to another.
 */
export function canTransition(currentState, nextState) {
  return transitions[currentState]?.includes(nextState) ?? false;
}

/**
 * Validates a booking state transition.
 * Throws DomainError when the transition is not allowed.
 */
export function assertTransition(currentState, nextState) {
  if (!canTransition(currentState, nextState)) {
    const error = new DomainError(
      `Invalid booking transition: ${currentState} -> ${nextState}`
    );

    error.code = 'INVALID_TRANSITION';
    throw error;
  }

  return true;
}
