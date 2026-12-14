import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('50 concurrent attempts for the final ticket produce exactly one booking', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'ticket-oversell-'));
  process.env.DATABASE_PATH = join(directory, 'oversell-test.db');

  const { SQLiteRepository } = await import('../src/repositories/sqlite.js');
  const { db, closeDatabase } = await import('../src/db/database.js');

  try {
    const repository = new SQLiteRepository();
    const eventId = randomUUID();
    const tierId = randomUUID();

    await repository.saveEvent({
      id: eventId,
      title: 'Concurrency Test',
      description: '',
      city: 'Lagos',
      venue: 'Test Venue',
      date: '2027-06-30',
      status: 'published',
      createdAt: new Date().toISOString()
    });

    await repository.saveTier({
      id: tierId,
      eventId,
      name: 'Last Ticket',
      priceKobo: 10000,
      capacity: 1,
      sold: 0
    });

    const attempts = await Promise.allSettled(
      Array.from({ length: 50 }, (_, index) =>
        repository.createBookingAtomic({
          reference: `TEST-${randomUUID()}`,
          userId: `user-${index}`,
          eventId,
          tierId,
          quantity: 1,
          totalKobo: 10000,
          status: 'pending',
          createdAt: new Date().toISOString()
        })
      )
    );

    const successes = attempts.filter(
      result => result.status === 'fulfilled'
    );

    const soldOut = attempts.filter(
      result => result.status === 'rejected' &&
        result.reason.code === 'SOLD_OUT'
    );

    const tier = await repository.getTier(tierId);
    const bookingCount = db.prepare(
      'SELECT COUNT(*) AS count FROM bookings'
    ).get().count;

    assert.equal(successes.length, 1);
    assert.equal(soldOut.length, 49);
    assert.equal(tier.sold, 1);
    assert.equal(tier.available, 0);
    assert.equal(bookingCount, 1);
  } finally {
    closeDatabase();
    rmSync(directory, { recursive: true, force: true });
  }
});
