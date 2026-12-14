import { createApp } from './http/app.js';
import { PORT } from './config.js';

const server = createApp();

server.listen(PORT, () => {
  console.log(`Event Booking API running on port ${PORT}`);
});
