import { Router } from 'express';
import { authenticate, currentUser } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { CancellationService } from '../services/cancellationService';
import { parseId } from '../validation/params';

/** Mounted at /api → POST /api/bookings/:id/cancel */
export function cancellationRoutes(service: CancellationService): Router {
  const router = Router();

  router.post(
    '/bookings/:id/cancel',
    authenticate,
    asyncHandler((req, res) => {
      res.json(service.cancel(currentUser(req).id, parseId(req.params.id, 'booking id')));
    }),
  );

  return router;
}
