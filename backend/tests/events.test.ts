import request from 'supertest';
import { bearer, createAdmin, createEvent, createTestContext, registerUser, TestContext, validEvent } from './helpers';

describe('Events API', () => {
  let ctx: TestContext;
  let admin: { token: string };
  let user: { token: string };

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await createAdmin(ctx);
    user = await registerUser(ctx);
  });
  afterEach(() => ctx.cleanup());

  describe('authentication & authorisation', () => {
    it('rejects requests without a token', async () => {
      expect((await request(ctx.app).get('/api/events')).status).toBe(401);
      expect((await request(ctx.app).post('/api/events').send(validEvent())).status).toBe(401);
    });

    it('rejects an invalid token', async () => {
      const res = await request(ctx.app).get('/api/events').set(bearer('garbage.token.value'));
      expect(res.status).toBe(401);
    });

    it('forbids normal users from admin operations', async () => {
      const event = await createEvent(ctx, admin.token);
      const auth = bearer(user.token);
      expect((await request(ctx.app).post('/api/events').set(auth).send(validEvent())).status).toBe(403);
      expect((await request(ctx.app).put(`/api/events/${event.id}`).set(auth).send({ name: 'x' })).status).toBe(403);
      expect((await request(ctx.app).delete(`/api/events/${event.id}`).set(auth)).status).toBe(403);
      expect((await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(auth).send({ seats: 5 })).status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event with every required field', async () => {
      const res = await request(ctx.app).post('/api/events').set(bearer(admin.token)).send(validEvent({ code: 'jazz-1' }));
      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        code: 'JAZZ-1', // codes are normalised to upper case
        name: 'Jazz Night',
        venue: 'Blue Hall',
        category: 'concert',
        dateTime: '2030-06-01T19:00:00.000Z',
        price: 49.99,
        seatsAvailable: 100,
      });
    });

    it('rejects a duplicate event code (case-insensitively) with a clear error', async () => {
      await createEvent(ctx, admin.token, { code: 'DUP-1' });
      const res = await request(ctx.app).post('/api/events').set(bearer(admin.token)).send(validEvent({ code: 'dup-1' }));
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code.*already exists/i);
    });

    it.each([
      ['missing name', { name: undefined }],
      ['blank venue', { venue: '   ' }],
      ['negative price', { price: -1 }],
      ['non-numeric price', { price: 'free' }],
      ['invalid date', { dateTime: 'next friday' }],
      ['negative seats', { seatsAvailable: -5 }],
      ['fractional seats', { seatsAvailable: 2.5 }],
      ['blank code', { code: '' }],
    ])('rejects %s with 400', async (_label, override) => {
      const res = await request(ctx.app).post('/api/events').set(bearer(admin.token)).send(validEvent(override));
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      await createEvent(ctx, admin.token, { code: 'LATE', dateTime: '2030-09-01T10:00:00.000Z' });
      await createEvent(ctx, admin.token, { code: 'SOON', dateTime: '2030-02-01T10:00:00.000Z' });
      await createEvent(ctx, admin.token, { code: 'PAST', dateTime: '2029-12-31T23:59:59.000Z' });

      const res = await request(ctx.app).get('/api/events').set(bearer(user.token));
      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATE']);
    });

    it('drops an event from the list once its start time passes', async () => {
      await createEvent(ctx, admin.token, { code: 'E1', dateTime: '2030-03-01T10:00:00.000Z' });
      ctx.setNow('2030-03-01T10:00:00.000Z');
      const res = await request(ctx.app).get('/api/events').set(bearer(user.token));
      expect(res.body).toEqual([]);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update event details (partial updates allowed)', async () => {
      const event = await createEvent(ctx, admin.token);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin.token)).send({ name: 'Renamed', price: 10 });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: event.id, name: 'Renamed', price: 10, venue: 'Blue Hall' });
    });

    it('rejects changing the code to one used by another event', async () => {
      await createEvent(ctx, admin.token, { code: 'TAKEN' });
      const other = await createEvent(ctx, admin.token, { code: 'OTHER' });
      const res = await request(ctx.app).put(`/api/events/${other.id}`).set(bearer(admin.token)).send({ code: 'taken' });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('allows re-sending the event’s own code', async () => {
      const event = await createEvent(ctx, admin.token, { code: 'KEEP' });
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin.token)).send({ code: 'KEEP', name: 'Same code' });
      expect(res.status).toBe(200);
    });

    it('returns 404 for an unknown event and 400 for an empty body', async () => {
      const event = await createEvent(ctx, admin.token);
      expect((await request(ctx.app).put('/api/events/9999').set(bearer(admin.token)).send({ name: 'x' })).status).toBe(404);
      expect((await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin.token)).send({})).status).toBe(400);
      expect((await request(ctx.app).put('/api/events/abc').set(bearer(admin.token)).send({ name: 'x' })).status).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event', async () => {
      const event = await createEvent(ctx, admin.token);
      expect((await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(admin.token))).status).toBe(204);
      const list = await request(ctx.app).get('/api/events').set(bearer(user.token));
      expect(list.body).toEqual([]);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await request(ctx.app).delete('/api/events/9999').set(bearer(admin.token))).status).toBe(404);
    });

    it('refuses to delete an event that still has confirmed bookings', async () => {
      const event = await createEvent(ctx, admin.token);
      ctx.db
        .prepare(`INSERT INTO bookings (user_id, event_id, tickets, total_price_cents, booked_at, status) VALUES (1, ?, 1, 100, ?, 'confirmed')`)
        .run(event.id, '2030-01-01T00:00:00.000Z');
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(admin.token));
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/confirmed bookings/i);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats to an event', async () => {
      const event = await createEvent(ctx, admin.token, { seatsAvailable: 10 });
      const res = await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(bearer(admin.token)).send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it.each([[0], [-3], [1.5], ['5'], [undefined]])('rejects seats=%p with 400', async (seats) => {
      const event = await createEvent(ctx, admin.token, { seatsAvailable: 10 });
      const res = await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(bearer(admin.token)).send({ seats });
      expect(res.status).toBe(400);
      const after = await request(ctx.app).get('/api/events').set(bearer(admin.token));
      expect(after.body[0].seatsAvailable).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).post('/api/events/9999/add-seats').set(bearer(admin.token)).send({ seats: 5 });
      expect(res.status).toBe(404);
    });
  });
});
