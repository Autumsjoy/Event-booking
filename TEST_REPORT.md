# Test report

Generated on 2026-12-13 by running `npm run test:coverage` (backend) and `npm test` (frontend).

## Summary

| Suite | Result |
|---|---|
| Backend (Jest + Supertest, SQLite file DB per test) | 5 suites, 80 tests, all passing |
| Frontend (Vitest + Testing Library) | 3 files, 17 tests, all passing |
| Backend coverage | 96.6% statements · 85.2% branches · 96.8% functions · 97.3% lines |

## Backend output
```
PASS tests/events.test.ts (7.068 s)
  Events API
      ✓ rejects requests without a token (142 ms)
      ✓ rejects an invalid token (82 ms)
      ✓ forbids normal users from admin operations (97 ms)
      ✓ lets an admin create an event with every required field (86 ms)
      ✓ rejects a duplicate event code (case-insensitively) with a clear error (85 ms)
      ✓ rejects missing name with 400 (84 ms)
      ✓ rejects blank venue with 400 (88 ms)
      ✓ rejects negative price with 400 (79 ms)
      ✓ rejects non-numeric price with 400 (92 ms)
      ✓ rejects invalid date with 400 (80 ms)
      ✓ rejects negative seats with 400 (81 ms)
      ✓ rejects fractional seats with 400 (79 ms)
      ✓ rejects blank code with 400 (80 ms)
      ✓ lists only upcoming events, soonest first (92 ms)
      ✓ drops an event from the list once its start time passes (83 ms)
      ✓ lets an admin update event details (partial updates allowed) (91 ms)
      ✓ rejects changing the code to one used by another event (85 ms)
      ✓ allows re-sending the event’s own code (82 ms)
      ✓ returns 404 for an unknown event and 400 for an empty body (96 ms)
      ✓ deletes an event (86 ms)
      ✓ returns 404 for an unknown event (81 ms)
      ✓ refuses to delete an event that still has confirmed bookings (84 ms)
      ✓ adds seats to an event (85 ms)
      ✓ rejects seats=0 with 400 (88 ms)
      ✓ rejects seats=-3 with 400 (91 ms)
      ✓ rejects seats=1.5 with 400 (86 ms)
      ✓ rejects seats="5" with 400 (89 ms)
      ✓ rejects seats=undefined with 400 (116 ms)
      ✓ returns 404 for an unknown event (80 ms)
PASS tests/booking.test.ts
  Booking API
    ✓ requires authentication (100 ms)
    ✓ books tickets, reduces seats and stores a complete booking record (92 ms)
    ✓ can book exactly the remaining seats, leaving the event sold out (83 ms)
    ✓ keeps the price paid even if the admin changes the ticket price later (101 ms)
    ✓ rejects tickets=0 with 400 and leaves seats unchanged (103 ms)
    ✓ rejects tickets=-1 with 400 and leaves seats unchanged (84 ms)
    ✓ rejects tickets=1.5 with 400 and leaves seats unchanged (79 ms)
    ✓ rejects tickets="2" with 400 and leaves seats unchanged (78 ms)
    ✓ rejects tickets=null with 400 and leaves seats unchanged (87 ms)
    ✓ rejects tickets=undefined with 400 and leaves seats unchanged (79 ms)
    ✓ rejects more tickets than seats available and leaves seats unchanged (85 ms)
    ✓ rejects booking an event that has already started (101 ms)
    ✓ returns 404 for an unknown event (77 ms)
    ✓ never oversells when several bookings add up to more than the seats (84 ms)
      ✓ lists only the caller’s bookings, newest first, with event details (151 ms)
      ✓ requires authentication (75 ms)
PASS tests/search.test.ts
  GET /api/events/search
    ✓ requires authentication (111 ms)
    ✓ returns all upcoming events when no filter is given (88 ms)
    ✓ filters by name (partial, case-insensitive) (102 ms)
    ✓ filters by venue (partial, case-insensitive) (88 ms)
    ✓ filters by category (case-insensitive exact match) (88 ms)
    ✓ filters by inclusive date range, treating a date-only "to" as the whole day (92 ms)
    ✓ filters by price range (inclusive) (88 ms)
    ✓ combines filters with AND (97 ms)
    ✓ supports a free-text q that matches name or venue (97 ms)
    ✓ treats % and _ in the search text literally (91 ms)
    ✓ never returns past events (97 ms)
    ✓ rejects min > max with 400 (88 ms)
    ✓ rejects from > to with 400 (92 ms)
    ✓ rejects bad date with 400 (90 ms)
    ✓ rejects bad price with 400 (89 ms)
    ✓ rejects negative price with 400 (96 ms)
PASS tests/auth.test.ts
  Auth API
      ✓ creates a user and returns a token without leaking the password hash (90 ms)
      ✓ never lets a caller choose their own role (73 ms)
      ✓ stores a hashed password, not the plain text (77 ms)
      ✓ rejects a duplicate email regardless of case (158 ms)
      ✓ rejects missing name with 400 (6 ms)
      ✓ rejects invalid email with 400 (4 ms)
      ✓ rejects short password with 400 (7 ms)
      ✓ rejects missing password with 400 (4 ms)
      ✓ returns a token for valid credentials (email is case-insensitive) (141 ms)
      ✓ rejects a wrong password with 401 (139 ms)
      ✓ rejects an unknown email with the same 401 message (no user enumeration) (141 ms)
      ✓ rejects a malformed body with 400 (81 ms)
PASS tests/cancellation.test.ts
  POST /api/bookings/:id/cancel
    ✓ requires authentication (105 ms)
    ✓ marks the booking cancelled and returns its tickets to the seats available (84 ms)
    ✓ shows the cancelled booking (with its new status) in my bookings (85 ms)
    ✓ forbids anyone but the booking owner — including admins (164 ms)
    ✓ cannot cancel twice and does not return the tickets a second time (90 ms)
    ✓ cannot cancel once the event has started (82 ms)
    ✓ returns 404 for an unknown booking and 400 for a malformed id (83 ms)
```

## Backend coverage
```
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------|---------|----------|---------|---------|-------------------
All files                |   96.56 |    85.22 |   96.77 |   97.28 |                   
 src                     |   97.33 |       80 |   84.61 |     100 |                   
  app.ts                 |   97.14 |    33.33 |      50 |     100 | 26-27             
  clock.ts               |   66.66 |      100 |       0 |     100 |                   
  config.ts              |     100 |      100 |     100 |     100 |                   
  db.ts                  |     100 |      100 |     100 |     100 |                   
  errors.ts              |     100 |    33.33 |     100 |     100 | 24-29             
  models.ts              |     100 |      100 |     100 |     100 |                   
 src/auth                |     100 |      100 |     100 |     100 |                   
  tokens.ts              |     100 |      100 |     100 |     100 |                   
 src/middleware          |    82.6 |     64.7 |   88.88 |   83.33 |                   
  auth.ts                |      95 |    85.71 |     100 |     100 | 42                
  errorHandler.ts        |   73.07 |       50 |   83.33 |      72 | 15,32-38          
 src/repositories        |   95.31 |      100 |     100 |   94.91 |                   
  bookingRepository.ts   |     100 |      100 |     100 |     100 |                   
  eventRepository.ts     |   94.87 |      100 |     100 |   94.44 | 25,66             
  userRepository.ts      |    92.3 |      100 |     100 |   91.66 | 18                
 src/routes              |     100 |      100 |     100 |     100 |                   
  auth.ts                |     100 |      100 |     100 |     100 |                   
  bookings.ts            |     100 |      100 |     100 |     100 |                   
  cancellation.ts        |     100 |      100 |     100 |     100 |                   
  eventSearch.ts         |     100 |      100 |     100 |     100 |                   
  events.ts              |     100 |      100 |     100 |     100 |                   
 src/services            |    99.2 |     92.5 |     100 |     100 |                   
  authService.ts         |     100 |      100 |     100 |     100 |                   
  bookingService.ts      |   95.45 |       80 |     100 |     100 | 30                
  cancellationService.ts |     100 |      100 |     100 |     100 |                   
  eventSearchService.ts  |     100 |    95.45 |     100 |     100 | 47                
  eventService.ts        |     100 |       75 |     100 |     100 | 23                
 src/validation          |     100 |      100 |     100 |     100 |                   
  authSchemas.ts         |     100 |      100 |     100 |     100 |                   
  bookingSchemas.ts      |     100 |      100 |     100 |     100 |                   
  eventSchemas.ts        |     100 |      100 |     100 |     100 |                   
  params.ts              |     100 |      100 |     100 |     100 |                   
-------------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 96.56% ( 394/408 )
Branches     : 85.22% ( 75/88 )
Functions    : 96.77% ( 90/93 )
Lines        : 97.28% ( 358/368 )
================================================================================
```

## Frontend output
```

 RUN  v2.1.9 /home/claude/event-ticket-booking/frontend

 ✓ src/components/BookDialog.test.jsx (4 tests) 256ms
 ✓ src/lib/eventStatus.test.js (9 tests) 3ms
 ✓ src/components/TicketCard.test.jsx (4 tests) 183ms

 Test Files  3 passed (3)
      Tests  17 passed (17)
   Start at  16:31:53
   Duration  2.88s (transform 151ms, setup 212ms, collect 374ms, tests 443ms, environment 986ms, prepare 350ms)

```
