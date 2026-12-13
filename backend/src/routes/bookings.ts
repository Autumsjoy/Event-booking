import { Router } from 'express';
import { authenticate, currentUser } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { BookingService } from '../services/bookingService';
import { bookSchema } from '../validation/bookingSchemas';
import { parseId } from '../validation/params';

/** Mounted at /api → POST /api/events/:id/book, GET /api/bookings/me */
export function bookingRoutes(service: BookingService): Router {
  const router = Router();

  router.post(
    '/events/:id/book',
    authenticate,
    asyncHandler((req, res) => {
      const { tickets } = bookSchema.parse(req.body);
      res.status(201).json(service.book(currentUser(req).id, parseId(req.params.id), tickets));
    }),
  );

  router.get('/bookings/me', authenticate, (req, res) => {
    res.json(service.listForUser(currentUser(req).id));
  });

  return router;
}
