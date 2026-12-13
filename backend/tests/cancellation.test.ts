import request from 'supertest';
import { bearer, createAdmin, createEvent, createTestContext, registerUser, TestContext } from './helpers';

describe('POST /api/bookings/:id/cancel', () => {
  let ctx: TestContext;
  let admin: { token: string };
  let user: { token: string };
  let event: { id: number };
  let bookingId: number;

  const cancel = (id: number, token = user.token) => request(ctx.app).post(`/api/bookings/${id}/cancel`).set(bearer(token));
  const seats = () => (ctx.db.prepare('SELECT seats_available AS s FROM events WHERE id = ?').get(event.id) as { s: number }).s;

  beforeEach(async () => {
    ctx = createTestContext();
    admin = await createAdmin(ctx);
    user = await registerUser(ctx);
    event = await createEvent(ctx, admin.token, { seatsAvailable: 10, dateTime: '2030-03-01T10:00:00.000Z' });
    const res = await request(ctx.app).post(`/api/events/${event.id}/book`).set(bearer(user.token)).send({ tickets: 4 });
    bookingId = res.body.id;
  });
  afterEach(() => ctx.cleanup());

  it('requires authentication', async () => {
    expect((await request(ctx.app).post(`/api/bookings/${bookingId}/cancel`)).status).toBe(401);
  });

  it('marks the booking cancelled and returns its tickets to the seats available', async () => {
    expect(seats()).toBe(6);
    ctx.setNow('2030-01-10T00:00:00.000Z');
    const res = await cancel(bookingId);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: bookingId, status: 'cancelled', cancelledAt: '2030-01-10T00:00:00.000Z' });
    expect(seats()).toBe(10);
  });

  it('shows the cancelled booking (with its new status) in my bookings', async () => {
    await cancel(bookingId);
    const mine = await request(ctx.app).get('/api/bookings/me').set(bearer(user.token));
    expect(mine.body[0]).toMatchObject({ id: bookingId, status: 'cancelled' });
  });

  it('forbids anyone but the booking owner — including admins', async () => {
    const other = await registerUser(ctx);
    expect((await cancel(bookingId, other.token)).status).toBe(403);
    expect((await cancel(bookingId, admin.token)).status).toBe(403);
    expect(seats()).toBe(6);
  });

  it('cannot cancel twice and does not return the tickets a second time', async () => {
    await cancel(bookingId);
    const again = await cancel(bookingId);
    expect(again.status).toBe(409);
    expect(again.body.error).toMatch(/already cancelled/i);
    expect(seats()).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    ctx.setNow('2030-03-01T10:00:00.000Z');
    const res = await cancel(bookingId);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/already started/i);
    expect(seats()).toBe(6);
  });

  it('returns 404 for an unknown booking and 400 for a malformed id', async () => {
    expect((await cancel(9999)).status).toBe(404);
    expect((await cancel('abc' as unknown as number)).status).toBe(400);
  });
});
