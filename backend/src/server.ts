import { createApp } from './app';
import { config } from './config';
import { openDatabase } from './db';

const db = openDatabase(config.databasePath);
const app = createApp(db);

app.listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});
