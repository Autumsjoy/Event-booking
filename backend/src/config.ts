import path from 'path';

/** Runtime configuration, read once from the environment with safe development defaults. */
export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '8h',
  databasePath: process.env.DATABASE_PATH ?? path.join(process.cwd(), 'data', 'tickets.db'),
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 10),
};
