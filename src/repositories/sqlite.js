import { db } from '../db/database.js';

export class SQLiteRepository {
  async saveEvent(event) {
    db.prepare(`
      INSERT INTO events
      (id, title, description, city, venue, date, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title=excluded.title,
        description=excluded.description,
        city=excluded.city,
        venue=excluded.venue,
        date=excluded.date,
        status=excluded.status
    `).run(
      event.id, event.title, event.description ?? '',
      event.city, event.venue, event.date, event.status,
      event.createdAt ?? new Date().toISOString()
    );
    return event;
  }

  async getEvent(id) {
    return db.prepare(`
      SELECT e.*,
        COALESCE((
          SELECT SUM(t.capacity - t.sold)
          FROM ticket_tiers t WHERE t.event_id = e.id
        ), 0) AS seatsLeft,
        (
          SELECT MIN(t.price_kobo)
          FROM ticket_tiers t WHERE t.event_id = e.id
        ) AS cheapestPriceCents
      FROM events e WHERE e.id = ?
    `).get(id) ?? null;
  }

  async listEvents() {
    return db.prepare(`
      SELECT e.*,
        COALESCE((
          SELECT SUM(t.capacity - t.sold)
          FROM ticket_tiers t WHERE t.event_id = e.id
        ), 0) AS seatsLeft,
        (
          SELECT MIN(t.price_kobo)
          FROM ticket_tiers t WHERE t.event_id = e.id
        ) AS cheapestPriceCents
      FROM events e
    `).all();
  }

  async saveTier(tier) {
    const capacity = tier.capacity ?? tier.quantity;
    const sold = tier.sold ?? (capacity - (tier.available ?? capacity));

    db.prepare(`
      INSERT INTO ticket_tiers
      (id, event_id, name, price_kobo, capacity, sold)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name=excluded.name,
        price_kobo=excluded.price_kobo,
        capacity=excluded.capacity,
        sold=excluded.sold
    `).run(
      tier.id,
      tier.eventId,
      tier.name,
      tier.priceKobo ?? tier.priceCents,
      capacity,
      sold
    );

    return tier;
  }

  async getTier(id) {
    const row = db.prepare(
      'SELECT * FROM ticket_tiers WHERE id = ?'
    ).get(id);

    if (!row) return null;

    return {
      id: row.id,
      eventId: row.event_id,
      name: row.name,
      priceKobo: row.price_kobo,
      priceCents: row.price_kobo,
      capacity: row.capacity,
      sold: row.sold,
      available: row.capacity - row.sold
    };
  }

  async listTiers(eventId) {
    return db.prepare(
      'SELECT * FROM ticket_tiers WHERE event_id = ?'
    ).all(eventId).map(row => ({
      id: row.id,
      eventId: row.event_id,
      name: row.name,
      priceKobo: row.price_kobo,
      priceCents: row.price_kobo,
      capacity: row.capacity,
      sold: row.sold,
      available: row.capacity - row.sold
    }));
  }

  async reserveInventory(tierId, quantity) {
    const result = db.prepare(`
      UPDATE ticket_tiers
      SET sold = sold + ?
      WHERE id = ? AND sold + ? <= capacity
    `).run(quantity, tierId, quantity);

    return result.changes === 1;
  }

  async releaseInventory(tierId, quantity) {
    const result = db.prepare(`
      UPDATE ticket_tiers
      SET sold = sold - ?
      WHERE id = ? AND sold >= ?
    `).run(quantity, tierId, quantity);

    return result.changes === 1;
  }

  async saveBooking(booking) {
    db.prepare(`
      INSERT INTO bookings
      (reference, user_id, event_id, tier_id, quantity,
       total_kobo, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(reference) DO UPDATE SET
        status=excluded.status
    `).run(
      booking.reference, booking.userId, booking.eventId,
      booking.tierId, booking.quantity, booking.totalKobo,
      booking.status, booking.createdAt
    );
    return booking;
  }

  async getBooking(reference) {
    const row = db.prepare(
      'SELECT * FROM bookings WHERE reference = ?'
    ).get(reference);

    if (!row) return null;

    return {
      reference: row.reference,
      userId: row.user_id,
      eventId: row.event_id,
      tierId: row.tier_id,
      quantity: row.quantity,
      totalKobo: row.total_kobo,
      status: row.status,
      createdAt: row.created_at
    };
  }

  async listBookings() {
    return db.prepare('SELECT * FROM bookings').all();
  }

  async createBookingAtomic(booking) {
    db.exec('BEGIN IMMEDIATE');

    try {
      const reservation = db.prepare(`
        UPDATE ticket_tiers
        SET sold = sold + ?
        WHERE id = ?
        AND sold + ? <= capacity
      `).run(booking.quantity, booking.tierId, booking.quantity);

      if (Number(reservation.changes) !== 1) {
        throw Object.assign(new Error('Ticket is sold out'), {
          code: 'SOLD_OUT'
        });
      }

      db.prepare(`
        INSERT INTO bookings (
          reference, user_id, event_id, tier_id,
          quantity, total_kobo, status, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        booking.reference,
        booking.userId,
        booking.eventId,
        booking.tierId,
        booking.quantity,
        booking.totalKobo,
        booking.status,
        booking.createdAt
      );

      db.exec('COMMIT');
      return booking;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  async cancelBookingAtomic(reference) {
    db.exec('BEGIN IMMEDIATE');

    try {
      const row = db.prepare(
        'SELECT * FROM bookings WHERE reference = ?'
      ).get(reference);

      if (!row) {
        throw Object.assign(new Error('Booking not found'), {
          code: 'NOT_FOUND'
        });
      }

      if (!['pending', 'paid'].includes(row.status)) {
        throw Object.assign(new Error('Booking cannot be cancelled'), {
          code: 'INVALID_TRANSITION'
        });
      }

      const release = db.prepare(`
        UPDATE ticket_tiers
        SET sold = sold - ?
        WHERE id = ?
        AND sold >= ?
      `).run(row.quantity, row.tier_id, row.quantity);

      if (Number(release.changes) !== 1) {
        throw new Error('Could not release reserved inventory');
      }

      const cancelledAt = new Date().toISOString();

      db.prepare(`
        UPDATE bookings
        SET status = 'cancelled'
        WHERE reference = ?
      `).run(reference);

      db.exec('COMMIT');

      return {
        reference: row.reference,
        userId: row.user_id,
        eventId: row.event_id,
        tierId: row.tier_id,
        quantity: row.quantity,
        totalKobo: row.total_kobo,
        status: 'cancelled',
        createdAt: row.created_at,
        cancelledAt
      };
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  async clear() {
    db.exec(`
      DELETE FROM bookings;
      DELETE FROM ticket_tiers;
      DELETE FROM events;
    `);
  }
}


