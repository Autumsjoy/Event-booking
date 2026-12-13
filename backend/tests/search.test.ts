import request from 'supertest';
import { bearer, createAdmin, createEvent, createTestContext, registerUser, TestContext } from './helpers';

describe('GET /api/events/search', () => {
  let ctx: TestContext;
  let token: string;

  const search = (query: Record<string, string>) => request(ctx.app).get('/api/events/search').query(query).set(bearer(token));
  const codes = (res: request.Response) => res.body.map((e: { code: string }) => e.code).sort();

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await createAdmin(ctx);
    token = (await registerUser(ctx)).token;
    await createEvent(ctx, admin.token, { code: 'A', name: 'Jazz Night', venue: 'Blue Hall', category: 'concert', price: 50, dateTime: '2030-02-10T18:00:00.000Z' });
    await createEvent(ctx, admin.token, { code: 'B', name: 'Tech Summit', venue: 'Expo Centre', category: 'conference', price: 200, dateTime: '2030-03-15T09:00:00.000Z' });
    await createEvent(ctx, admin.token, { code: 'C', name: 'Derby Day', venue: 'Blue Stadium', category: 'sports', price: 20, dateTime: '2030-04-20T15:00:00.000Z' });
    await createEvent(ctx, admin.token, { code: 'D', name: '100% Comedy', venue: 'Old Theatre', category: 'theatre', price: 35, dateTime: '2030-05-01T20:00:00.000Z' });
    await createEvent(ctx, admin.token, { code: 'OLD', name: 'Jazz Yesterday', venue: 'Blue Hall', category: 'concert', price: 10, dateTime: '2029-12-01T20:00:00.000Z' });
  });
  afterEach(() => ctx.cleanup());

  it('requires authentication', async () => {
    expect((await request(ctx.app).get('/api/events/search')).status).toBe(401);
  });

  it('returns all upcoming events when no filter is given', async () => {
    expect(codes(await search({}))).toEqual(['A', 'B', 'C', 'D']);
  });

  it('filters by name (partial, case-insensitive)', async () => {
    expect(codes(await search({ name: 'jazz' }))).toEqual(['A']);
  });

  it('filters by venue (partial, case-insensitive)', async () => {
    expect(codes(await search({ venue: 'BLUE' }))).toEqual(['A', 'C']);
  });

  it('filters by category (case-insensitive exact match)', async () => {
    expect(codes(await search({ category: 'Sports' }))).toEqual(['C']);
  });

  it('filters by inclusive date range, treating a date-only "to" as the whole day', async () => {
    expect(codes(await search({ from: '2030-03-01', to: '2030-04-20' }))).toEqual(['B', 'C']);
  });

  it('filters by price range (inclusive)', async () => {
    expect(codes(await search({ minPrice: '30', maxPrice: '50' }))).toEqual(['A', 'D']);
  });

  it('combines filters with AND', async () => {
    expect(codes(await search({ venue: 'blue', maxPrice: '30' }))).toEqual(['C']);
  });

  it('supports a free-text q that matches name or venue', async () => {
    expect(codes(await search({ q: 'expo' }))).toEqual(['B']);
    expect(codes(await search({ q: 'derby' }))).toEqual(['C']);
  });

  it('treats % and _ in the search text literally', async () => {
    expect(codes(await search({ name: '100%' }))).toEqual(['D']);
    expect(codes(await search({ name: '%' }))).toEqual(['D']);
  });

  it('never returns past events', async () => {
    expect(codes(await search({ name: 'Jazz' }))).not.toContain('OLD');
  });

  it.each([
    ['min > max', { minPrice: '100', maxPrice: '10' }],
    ['from > to', { from: '2030-05-01', to: '2030-01-01' }],
    ['bad date', { from: 'soon' }],
    ['bad price', { minPrice: 'cheap' }],
    ['negative price', { minPrice: '-5' }],
  ])('rejects %s with 400', async (_label, query) => {
    expect((await search(query)).status).toBe(400);
  });
});
