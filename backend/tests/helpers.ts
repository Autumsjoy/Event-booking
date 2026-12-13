import fs from 'fs';
import os from 'os';
import path from 'path';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app';
import { Db, openDatabase } from '../src/db';
import { UserRepository } from '../src/repositories/userRepository';

/** Everything a test needs: an app wired to a throw-away on-disk SQLite file and a controllable clock. */
export interface TestContext {
  app: ReturnType<typeof createApp>;
  db: Db;
  setNow(date: Date | string): void;
  cleanup(): void;
}

export const DEFAULT_NOW = '2030-01-01T00:00:00.000Z';

export function createTestContext(): TestContext {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tickets-test-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  let now = new Date(DEFAULT_NOW);
  const app = createApp(db, { clock: () => new Date(now) });
  return {
    app,
    db,
    setNow: (date) => {
      now = new Date(date);
    },
    cleanup: () => {
      db.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

let counter = 0;

/** Registers a normal user through the public API and returns their token and id. */
export async function registerUser(ctx: TestContext, overrides: Partial<{ name: string; email: string; password: string }> = {}) {
  counter += 1;
  const body = { name: 'Test User', email: `user${counter}@example.com`, password: 'Password123', ...overrides };
  const res = await request(ctx.app).post('/api/auth/register').send(body);
  return { token: res.body.token as string, id: res.body.user.id as number, email: body.email };
}

/** Admins cannot self-register, so insert one directly and log in through the API. */
export async function createAdmin(ctx: TestContext) {
  counter += 1;
  const email = `admin${counter}@example.com`;
  new UserRepository(ctx.db).create({
    name: 'Admin',
    email,
    passwordHash: bcrypt.hashSync('Password123', 4),
    role: 'admin',
  });
  const res = await request(ctx.app).post('/api/auth/login').send({ email, password: 'Password123' });
  return { token: res.body.token as string, id: res.body.user.id as number };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export function validEvent(overrides: Record<string, unknown> = {}) {
  counter += 1;
  return {
    code: `EVT-${counter}`,
    name: 'Jazz Night',
    venue: 'Blue Hall',
    category: 'concert',
    dateTime: '2030-06-01T19:00:00.000Z',
    price: 49.99,
    seatsAvailable: 100,
    ...overrides,
  };
}

export async function createEvent(ctx: TestContext, adminToken: string, overrides: Record<string, unknown> = {}) {
  const res = await request(ctx.app).post('/api/events').set(bearer(adminToken)).send(validEvent(overrides));
  if (res.status !== 201) throw new Error(`createEvent failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body as { id: number; code: string; seatsAvailable: number; price: number };
}
