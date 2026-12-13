import bcrypt from 'bcryptjs';
import { config } from './config';
import { openDatabase } from './db';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';

/** Creates the admin account (from ADMIN_EMAIL / ADMIN_PASSWORD) and a few demo events. Safe to re-run. */
const db = openDatabase(config.databasePath);
const users = new UserRepository(db);
const events = new EventRepository(db);

const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? 'Admin@12345';

if (!users.findByEmail(email)) {
  users.create({ name: 'Admin', email, passwordHash: bcrypt.hashSync(password, config.bcryptRounds), role: 'admin' });
  console.log(`Created admin ${email}`);
} else {
  console.log(`Admin ${email} already exists`);
}

const day = 24 * 60 * 60 * 1000;
const inDays = (n: number, hour: number) => {
  const d = new Date(Date.now() + n * day);
  d.setUTCHours(hour, 0, 0, 0);
  return d.toISOString();
};

const demo = [
  { code: 'JAZZ-001', name: 'Midnight Jazz Sessions', venue: 'Blue Note Hall', category: 'concert', dateTime: inDays(9, 19), price: 45, seatsAvailable: 120 },
  { code: 'TECH-101', name: 'DevSummit 2027', venue: 'Expo Convention Centre', category: 'conference', dateTime: inDays(21, 9), price: 199, seatsAvailable: 400 },
  { code: 'DERBY-07', name: 'City Derby: United vs Rovers', venue: 'Riverside Stadium', category: 'sports', dateTime: inDays(14, 15), price: 30, seatsAvailable: 5000 },
  { code: 'HAMLET-1', name: 'Hamlet', venue: 'Old Vic Theatre', category: 'theatre', dateTime: inDays(30, 18), price: 62.5, seatsAvailable: 8 },
  { code: 'INDIE-22', name: 'Indie Night Open Air', venue: 'Greenfield Park', category: 'concert', dateTime: inDays(45, 17), price: 25, seatsAvailable: 800 },
  { code: 'AI-DAY-3', name: 'Applied AI Workshop Day', venue: 'Innovation Lab', category: 'conference', dateTime: inDays(60, 10), price: 80, seatsAvailable: 60 },
];
for (const e of demo) {
  try {
    events.create(e);
    console.log(`Added event ${e.code}`);
  } catch {
    console.log(`Event ${e.code} already exists`);
  }
}
db.close();
