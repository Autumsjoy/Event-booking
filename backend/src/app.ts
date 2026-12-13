import cors from 'cors';
import express from 'express';
import { Clock, systemClock } from './clock';
import { Db } from './db';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/auth';
import { AuthService } from './services/authService';

export interface AppOptions {
  /** Override "now" (used by tests to exercise time-based rules). */
  clock?: Clock;
}

/** Composition root: wires repositories → services → routes. No business logic lives here. */
export function createApp(db: Db, options: AppOptions = {}) {
  const clock = options.clock ?? systemClock;
  const users = new UserRepository(db);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(new AuthService(users)));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
