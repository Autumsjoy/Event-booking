import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { EventSearchService, searchSchema } from '../services/eventSearchService';

/** Mounted at /api → GET /api/events/search */
export function eventSearchRoutes(service: EventSearchService): Router {
  const router = Router();

  router.get(
    '/events/search',
    authenticate,
    asyncHandler((req, res) => {
      res.json(service.search(searchSchema.parse(req.query)));
    }),
  );

  return router;
}
