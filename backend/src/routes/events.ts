import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { EventService } from '../services/eventService';
import { addSeatsSchema, createEventSchema, updateEventSchema } from '../validation/eventSchemas';
import { parseId } from '../validation/params';

/** Mounted at /api/events. Reading needs a login; changing events needs an admin. */
export function eventRoutes(service: EventService): Router {
  const router = Router();

  router.get('/', authenticate, (_req, res) => {
    res.json(service.listUpcoming());
  });

  router.post(
    '/',
    authenticate,
    requireAdmin,
    asyncHandler((req, res) => {
      res.status(201).json(service.create(createEventSchema.parse(req.body)));
    }),
  );

  router.put(
    '/:id',
    authenticate,
    requireAdmin,
    asyncHandler((req, res) => {
      res.json(service.update(parseId(req.params.id), updateEventSchema.parse(req.body)));
    }),
  );

  router.delete(
    '/:id',
    authenticate,
    requireAdmin,
    asyncHandler((req, res) => {
      service.remove(parseId(req.params.id));
      res.status(204).end();
    }),
  );

  router.post(
    '/:id/add-seats',
    authenticate,
    requireAdmin,
    asyncHandler((req, res) => {
      res.json(service.addSeats(parseId(req.params.id), addSeatsSchema.parse(req.body).seats));
    }),
  );

  return router;
}
