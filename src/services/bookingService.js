import { randomUUID } from 'node:crypto';
import { assertTransition } from '../domain/bookingStateMachine.js';

export class BookingService {
  constructor(repository, paymentGateway) {
    this.repository = repository;
    this.paymentGateway = paymentGateway;
  }

  async createBooking({ userId, eventId, tierId, quantity }) {
    if (!userId || typeof userId !== 'string') {
      throw Object.assign(new Error('User ID is required'), {
        code: 'VALIDATION_ERROR'
      });
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw Object.assign(new Error('Quantity must be a positive whole number'), {
        code: 'VALIDATION_ERROR'
      });
    }

    const event = await this.repository.getEvent(eventId);

    if (!event || event.status !== 'published') {
      throw Object.assign(new Error('Published event not found'), {
        code: 'NOT_FOUND'
      });
    }

    const tier = await this.repository.getTier(tierId);

    if (!tier || tier.eventId !== eventId) {
      throw Object.assign(new Error('Ticket tier not found'), {
        code: 'NOT_FOUND'
      });
    }

    const priceKobo = tier.priceKobo ?? tier.priceCents;
    const totalKobo = priceKobo * quantity;

    if (!Number.isSafeInteger(priceKobo) || priceKobo < 0 ||
        !Number.isSafeInteger(totalKobo)) {
      throw Object.assign(new Error('Booking amount is invalid'), {
        code: 'VALIDATION_ERROR'
      });
    }

    const booking = {
      reference: `BK-${randomUUID()}`,
      userId,
      eventId,
      tierId,
      quantity,
      totalKobo,
      status: 'pending',
      createdAt: new Date().toISOString(),
      payment: null
    };

    if (typeof this.repository.createBookingAtomic === 'function') {
      return this.repository.createBookingAtomic(booking);
    }

    if (tier.available < quantity) {
      throw Object.assign(new Error('Insufficient ticket inventory'), {
        code: 'INSUFFICIENT_INVENTORY'
      });
    }

    tier.available -= quantity;
    event.seatsLeft -= quantity;

    await this.repository.saveTier(tier);
    await this.repository.saveEvent(event);

    return this.repository.saveBooking(booking);
  }

  async payBooking(reference, userId, paymentToken) {
    const booking = await this.repository.getBooking(reference);

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), {
        code: 'NOT_FOUND'
      });
    }

    if (booking.userId !== userId) {
      throw Object.assign(new Error('You cannot pay for another user booking'), {
        code: 'FORBIDDEN'
      });
    }

    assertTransition(booking.status, 'paid');

    const result = await this.paymentGateway.charge({
      amountCents: booking.totalKobo,
      paymentToken
    });

    if (!result.successful) {
      booking.payment = {
        successful: false,
        reason: result.reason
      };

      await this.repository.saveBooking(booking);
      return booking;
    }

    booking.status = 'paid';
    booking.payment = result;
    booking.paidAt = result.paidAt;

    return this.repository.saveBooking(booking);
  }

  async cancelBooking(reference, userId) {
    const booking = await this.repository.getBooking(reference);

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), {
        code: 'NOT_FOUND'
      });
    }

    if (booking.userId !== userId) {
      throw Object.assign(new Error('You cannot cancel another user booking'), {
        code: 'FORBIDDEN'
      });
    }

    assertTransition(booking.status, 'cancelled');

    if (typeof this.repository.cancelBookingAtomic === 'function') {
      return this.repository.cancelBookingAtomic(reference);
    }

    const tier = await this.repository.getTier(booking.tierId);
    const event = await this.repository.getEvent(booking.eventId);

    tier.available += booking.quantity;
    event.seatsLeft += booking.quantity;

    await this.repository.saveTier(tier);
    await this.repository.saveEvent(event);

    booking.status = 'cancelled';
    booking.cancelledAt = new Date().toISOString();

    return this.repository.saveBooking(booking);
  }
}
