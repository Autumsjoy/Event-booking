import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UnauthorizedError } from '../errors';
import { PublicUser, Role } from '../models';

export interface TokenPayload {
  sub: number;
  role: Role;
}

export function signToken(user: PublicUser): string {
  const payload = { role: user.role };
  return jwt.sign(payload, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    return { sub: Number(decoded.sub), role: decoded.role as Role };
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }
}
