import request from 'supertest';
import { bearer, createAdmin, createEvent, createTestContext, registerUser, TestContext } from './helpers';

describe('Booking API', () => {
  let ctx: TestContext;
  let admin: { token: string };
  let user: { token: string; id: number };

  const book = (eventId: number, body: unknown, token = user.token) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body as object);
  const seatsOf = async (eventId: number) => {
    const res = await request(ctx.app).get('/api/events').set(bearer(user.token));
    return res.body.find((e: { id: number }) => e.id === eventId)?.seatsAvailable as number;
  };

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await createAdmin(ctx);
    user = await registerUser(ctx);
  });
  afterEach(() => ctx.cleanup());

  it('requires authentication', async () => {
    const event = await createEvent(ctx, admin.token);
    const res = await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('books tickets, reduces seats and stores a complete booking record', async () => {
    ctx.setNow('2030-01-05T12:00:00.000Z');
    const event = await createEvent(ctx, admin.token, { price: 25.5, seatsAvailable: 10 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPrice: 76.5,
      status: 'confirmed',
      bookedAt: '2030-01-05T12:00:00.000Z',
    });
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('can book exactly the remaining seats, leaving the event sold out', async () => {
    const event = await createEvent(ctx, admin.token, { seatsAvailable: 4 });
    expect((await book(event.id, { tickets: 4 })).status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
    const again = await book(event.id, { tickets: 1 });
    expect(again.status).toBe(400);
    expect(again.body.error).toMatch(/sold out/i);
  });

  it('keeps the price paid even if the admin changes the ticket price later', async () => {
    const event = await createEvent(ctx, admin.token, { price: 40 });
    const booking = await book(event.id, { tickets: 2 });
    await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(admin.token)).send({ price: 999 });

    const mine = await request(ctx.app).get('/api/bookings/me').set(bearer(user.token));
    expect(mine.body.find((b: { id: number }) => b.id === booking.body.id).totalPrice).toBe(80);
  });

  it.each([[0], [-1], [1.5], ['2'], [null], [undefined]])('rejects tickets=%p with 400 and leaves seats unchanged', async (tickets) => {
    const event = await createEvent(ctx, admin.token, { seatsAvailable: 10 });
    const res = await book(event.id, { tickets });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/tickets/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects more tickets than seats available and leaves seats unchanged', async () => {
    const event = await createEvent(ctx, admin.token, { seatsAvailable: 3 });
    const res = await book(event.id, { tickets: 4 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/only 3 seats/i);
    expect(await seatsOf(event.id)).toBe(3);
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent(ctx, admin.token, { dateTime: '2030-03-01T10:00:00.000Z', seatsAvailable: 10 });
    ctx.setNow('2030-03-01T10:00:00.000Z');
    const res = await book(event.id, { tickets: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already (started|passed)/i);
    const row = ctx.db.prepare('SELECT seats_available AS s FROM events WHERE id = ?').get(event.id) as { s: number };
    expect(row.s).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    expect((await book(9999, { tickets: 1 })).status).toBe(404);
  });

  it('never oversells when several bookings add up to more than the seats', async () => {
    const event = await createEvent(ctx, admin.token, { seatsAvailable: 5 });
    const results = await Promise.all([book(event.id, { tickets: 3 }), book(event.id, { tickets: 3 })]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    expect(await seatsOf(event.id)).toBe(2);
  });

  describe('GET /api/bookings/me', () => {
    it('lists only the caller’s bookings, newest first, with event details', async () => {
      const other = await registerUser(ctx);
      const e1 = await createEvent(ctx, admin.token, { name: 'First' });
      const e2 = await createEvent(ctx, admin.token, { name: 'Second' });

      ctx.setNow('2030-01-02T00:00:00.000Z');
      await book(e1.id, { tickets: 1 });
      ctx.setNow('2030-01-03T00:00:00.000Z');
      await book(e2.id, { tickets: 2 });
      await book(e1.id, { tickets: 1 }, other.token);

      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(user.token));
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toMatchObject({ eventId: e2.id, tickets: 2, event: { name: 'Second', code: e2.code } });
      expect(res.body[1].event.name).toBe('First');
    });

    it('requires authentication', async () => {
      expect((await request(ctx.app).get('/api/bookings/me')).status).toBe(401);
    });
  });
});
