import cors from 'cors';
import express from 'express';
import { Clock, systemClock } from './clock';
import { Db } from './db';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { BookingRepository } from './repositories/bookingRepository';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/auth';
import { bookingRoutes } from './routes/bookings';
import { cancellationRoutes } from './routes/cancellation';
import { eventRoutes } from './routes/events';
import { eventSearchRoutes } from './routes/eventSearch';
import { AuthService } from './services/authService';
import { BookingService } from './services/bookingService';
import { CancellationService } from './services/cancellationService';
import { EventSearchService } from './services/eventSearchService';
import { EventService } from './services/eventService';

export interface AppOptions {
  /** Override "now" (used by tests to exercise time-based rules). */
  clock?: Clock;
}

/** Composition root: wires repositories → services → routes. No business logic lives here. */
export function createApp(db: Db, options: AppOptions = {}) {
  const clock = options.clock ?? systemClock;
  const users = new UserRepository(db);
  const events = new EventRepository(db);
  const bookings = new BookingRepository(db);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(new AuthService(users)));
  app.use('/api/events', eventRoutes(new EventService(events, clock)));
  app.use('/api', eventSearchRoutes(new EventSearchService(db, clock)));
  app.use('/api', bookingRoutes(new BookingService(db, events, bookings, clock)));
  app.use('/api', cancellationRoutes(new CancellationService(db, events, bookings, clock)));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
