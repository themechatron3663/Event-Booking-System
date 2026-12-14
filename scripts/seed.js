import { randomUUID } from 'node:crypto';
import { SQLiteRepository } from '../src/repositories/sqlite.js';
import { closeDatabase } from '../src/db/database.js';

const repository = new SQLiteRepository();
const id = randomUUID();

try {
  const event = {
    id,
    title: 'Build 5 Demonstration Event',
    description: 'Sample event created by the database seed script.',
    city: 'Lagos',
    venue: 'Demo Convention Centre',
    date: '2027-06-30',
    status: 'published',
    createdAt: new Date().toISOString()
  };

  await repository.saveEvent(event);

  await repository.saveTier({
    id: randomUUID(),
    eventId: id,
    name: 'Standard',
    priceKobo: 150000,
    capacity: 100,
    sold: 0
  });

  console.log('Seed completed successfully.');
  console.log(`Event ID: ${id}`);
  console.log('Ticket tier: Standard');
  console.log('Price: 150000 kobo');
  console.log('Capacity: 100');
} finally {
  closeDatabase();
}
