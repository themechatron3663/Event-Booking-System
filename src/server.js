import { createApp } from './http/app.js';
import { PORT } from './config.js';
import { SQLiteRepository } from './repositories/sqlite.js';
import { closeDatabase } from './db/database.js';

const repository = new SQLiteRepository();
const server = createApp({ repository });

server.listen(PORT, () => {
  console.log(`Event Booking API running on port ${PORT}`);
  console.log('Persistence: SQLite');
});

function shutdown() {
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
