import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthService } from '../services/authService';
import { loginSchema, registerSchema } from '../validation/authSchemas';

export function authRoutes(service: AuthService): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      res.status(201).json(await service.register(registerSchema.parse(req.body)));
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      res.json(await service.login(loginSchema.parse(req.body)));
    }),
  );

  return router;
}
