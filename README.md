# Stubhub Lite — Event Ticket Booking System

A full-stack event ticket booking app built test-first.

- **Backend:** Node.js · TypeScript · Express · SQLite (file-based, via `better-sqlite3`) · JWT auth · Zod validation · Jest + Supertest
- **Frontend:** React 18 · Vite · Tailwind CSS 3 · React Router · Vitest + Testing Library
- **Design:** every event is a "ticket" with a perforated stub holding the price and Book button.

## What it does

| Area | Features |
|---|---|
| Auth | Register, log in, JWT bearer tokens. Public sign-up only creates normal users; admins come from the seed script. |
| Events | Admins create / update / delete events and add seats. Everyone logged in can list upcoming events and search by name, venue, category, date range and price range. |
| Booking | Choose a number of tickets (1…seats left). Seats drop atomically; the booking stores user, event, tickets, total (price at booking time × tickets), timestamp and status. |
| Cancelling | Only the booking's owner, only before the event starts, never twice. Tickets return to the event. |

### Business rules and where they are enforced

| Rule | Behaviour | HTTP |
|---|---|---|
| Unique event code | Compared case-insensitively (codes are stored upper-case). Applies to create and update. | 409 |
| Ticket count | Must be a JSON whole number ≥ 1 and ≤ seats left. Seats never change on a rejected request. | 400 |
| No past events | Booking an event whose start time has passed is rejected. | 400 |
| Booking record | Total uses the price at booking time; later price edits don't change it. | – |
| Cancellation | Owner only (403 for anyone else, admins included); already cancelled → 409; event started → 400. | 403 / 409 / 400 |

Design decisions worth knowing:

- **Seat safety:** the decrement is `UPDATE … WHERE seats_available >= ?` inside a transaction, so the count can never go negative.
- **Money** is stored as integer cents.
- **Time is injected** (`Clock`) so "event already started" rules are tested deterministically.
- **Deleting** an event that still has confirmed bookings is refused with 409 (so customers aren't silently stripped of tickets).
- **PUT /api/events/:id** edits details (code, name, venue, category, date, price); seats change only through `add-seats`.
- **Search** returns upcoming events only. `to` as a bare date (`2030-04-20`) includes that whole day. A free-text `q` matches name or venue.

## Project layout

```
backend/
  src/
    app.ts              composition root (repositories → services → routes)
    db.ts, models.ts    schema + DTOs
    middleware/         auth (JWT, admin guard), error handler
    repositories/       SQL only
    services/           business rules
    routes/             HTTP only
    validation/         Zod schemas
    seed.ts             admin account + demo events
  tests/                helpers + 5 suites (auth, events, search, booking, cancellation)
frontend/
  src/pages/            Auth, Events, Bookings, Admin
  src/components/       TicketCard, BookDialog, EventForm, Navbar, Toast
  src/lib/              eventStatus (pure rules), format
```

## Run it locally

Requires Node.js 18+ (developed on 22).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # optional; sensible defaults exist
npm run seed                # creates admin@example.com / Admin@12345 and demo events
npm run dev                 # API on http://localhost:4000
```

Environment variables are read from the shell (`PORT`, `JWT_SECRET`, `DATABASE_PATH`, `BCRYPT_ROUNDS`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`). Use e.g. `export $(cat .env | xargs)` or set them inline. **Set a strong `JWT_SECRET` outside development.**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :4000)
```

Optional: `VITE_CURRENCY=INR npm run dev` changes the currency shown (default USD).

### 3. Try it

1. Open http://localhost:5173 and register, or log in as the seeded admin (`admin@example.com` / `Admin@12345`).
2. Book tickets from the events page, then look at **My bookings**.
3. As admin use **Manage events** to add, edit, delete events and add seats.

### Tests

```bash
cd backend  && npm test            # or: npm run test:coverage
cd frontend && npm test
```

See [TEST_REPORT.md](TEST_REPORT.md): backend 80 tests, frontend 17 tests, all passing; backend coverage ≈ 97% lines.

## API reference

All routes except `/api/auth/*` need `Authorization: Bearer <token>`. Errors look like `{ "error": "message" }`.

| Method & path | Who | Body / query |
|---|---|---|
| `POST /api/auth/register` | public | `{ name, email, password(≥8) }` → `{ user, token }` |
| `POST /api/auth/login` | public | `{ email, password }` → `{ user, token }` |
| `GET /api/events` | user | upcoming events, soonest first |
| `GET /api/events/search` | user | `q, name, venue, category, from, to, minPrice, maxPrice` |
| `POST /api/events` | admin | `{ code, name, venue, category, dateTime, price, seatsAvailable }` |
| `PUT /api/events/:id` | admin | any of code, name, venue, category, dateTime, price |
| `DELETE /api/events/:id` | admin | – |
| `POST /api/events/:id/add-seats` | admin | `{ seats }` |
| `POST /api/events/:id/book` | user | `{ tickets }` |
| `GET /api/bookings/me` | user | – |
| `POST /api/bookings/:id/cancel` | owner | – |

## Screenshots

> _Add your screenshots to `docs/screenshots/` and link them here after running the app._
> Suggested shots: login, events list with filters, booking dialog, My bookings, admin console, mobile view.

## Test-driven development

The history follows red → green per feature: a `test(...)` commit that fails (verified by running it), then a `feat(...)` commit that makes it pass. Order: auth → events (CRUD, unique code, add-seats) → search → booking → cancellation → frontend rules and components.

## My AI Usage

**Tools used:** Claude (Anthropic).

**How it was used:** Claude generated this whole project in a single conversation: it designed the API and schema, wrote the tests before the implementation for each backend feature, implemented the code, built the React/Tailwind UI, ran the test suites and a manual smoke test against the real server, and produced this README and the commit history. Every commit carries a `Co-authored-by: Claude` trailer.

**Reflection:** _TODO — write this yourself after reviewing the code. Be ready to explain, for example: why seat decrement is a guarded `UPDATE` inside a transaction; why the clock is injected; why ticket price is copied into the booking; why admins can't self-register; what you would change (rate limiting, refresh tokens, pagination, e2e tests, deployment)._

**Chat history:** see [`prompts/`](prompts/).

## Submitting

```bash
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle
```
