import request from 'supertest';
import { createTestContext, TestContext } from './helpers';

describe('Auth API', () => {
  let ctx: TestContext;
  beforeEach(() => {
    ctx = createTestContext();
  });
  afterEach(() => ctx.cleanup());

  const valid = { name: 'Asha', email: 'asha@example.com', password: 'Password123' };

  describe('POST /api/auth/register', () => {
    it('creates a user and returns a token without leaking the password hash', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send(valid);
      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
      expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    });

    it('never lets a caller choose their own role', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send({ ...valid, role: 'admin' });
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('stores a hashed password, not the plain text', async () => {
      await request(ctx.app).post('/api/auth/register').send(valid);
      const row = ctx.db.prepare('SELECT password_hash AS h FROM users').get() as { h: string };
      expect(row.h).not.toBe(valid.password);
      expect(row.h.startsWith('$2')).toBe(true);
    });

    it('rejects a duplicate email regardless of case', async () => {
      await request(ctx.app).post('/api/auth/register').send(valid);
      const res = await request(ctx.app).post('/api/auth/register').send({ ...valid, email: 'ASHA@example.com' });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it.each([
      ['missing name', { ...valid, name: '' }],
      ['invalid email', { ...valid, email: 'not-an-email' }],
      ['short password', { ...valid, password: 'short' }],
      ['missing password', { name: 'A', email: 'a@b.co' }],
    ])('rejects %s with 400', async (_label, body) => {
      const res = await request(ctx.app).post('/api/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app).post('/api/auth/register').send(valid);
    });

    it('returns a token for valid credentials (email is case-insensitive)', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({ email: 'Asha@Example.com', password: valid.password });
      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('asha@example.com');
    });

    it('rejects a wrong password with 401', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({ email: valid.email, password: 'WrongPassword1' });
      expect(res.status).toBe(401);
    });

    it('rejects an unknown email with the same 401 message (no user enumeration)', async () => {
      const wrongPw = await request(ctx.app).post('/api/auth/login').send({ email: valid.email, password: 'nope-nope-1' });
      const unknown = await request(ctx.app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'nope-nope-1' });
      expect(unknown.status).toBe(401);
      expect(unknown.body.error).toBe(wrongPw.body.error);
    });

    it('rejects a malformed body with 400', async () => {
      const res = await request(ctx.app).post('/api/auth/login').send({});
      expect(res.status).toBe(400);
    });
  });
});
