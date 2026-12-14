import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

process.env.DATABASE_PATH = resolve('data/oversell-demo.db');

const { SQLiteRepository } = await import('../src/repositories/sqlite.js');
const { closeDatabase } = await import('../src/db/database.js');

const repository = new SQLiteRepository();
const eventId = randomUUID();
const tierId = randomUUID();

try {
  await repository.saveEvent({
    id: eventId,
    title: 'Overselling Test Event',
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
    name: 'Final Ticket',
    priceKobo: 10000,
    capacity: 1,
    sold: 0
  });

  const attempts = await Promise.allSettled(
    Array.from({ length: 50 }, (_, index) =>
      repository.createBookingAtomic({
        reference: `OV-${randomUUID()}`,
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

  const successful = attempts.filter(result => result.status === 'fulfilled').length;
  const soldOut = attempts.filter(
    result => result.status === 'rejected' && result.reason.code === 'SOLD_OUT'
  ).length;

  const tier = await repository.getTier(tierId);

  console.log('\n========== OVERSELLING TEST ==========');
  console.log(`Total attempts: ${attempts.length}`);
  console.log(`Successful bookings: ${successful}`);
  console.log(`SOLD_OUT rejections: ${soldOut}`);
  console.log(`Tickets sold: ${tier.sold}`);
  console.log(`Tickets remaining: ${tier.available}`);

  if (successful !== 1 || soldOut !== 49 || tier.sold !== 1) {
    console.error('OVERSelling TEST FAILED');
    process.exitCode = 1;
  } else {
    console.log('OVERSELLING TEST PASSED');
  }
} finally {
  closeDatabase();
}
