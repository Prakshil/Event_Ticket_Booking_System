# Test report

Real execution output from `server/`:

- Command: `cd server && node node_modules/jest/bin/jest.js --runInBand --verbose --no-colors`
- Result: **4 test suites passed, 110 tests passed, 0 failed** (real MongoDB via `MONGODB_URI_TEST`)
- Raw output: [`jest-output.txt`](./jest-output.txt)

```text
Test Suites: 4 passed, 4 total
Tests:       110 passed, 110 total
Snapshots:   0 total
Time:        58.875 s
Ran all test suites.
```

---

## Rule coverage (R1–R12)

| Rule | Behaviour | Test(s) |
| ---- | --------- | ------- |
| R1 | Event code unique (normalised uppercase/trimmed) | `event.test.ts` — `POST /api/events › rejects a duplicate eventCode that differs only in case with 409` |
| R2 | Duplicate rejected on create and on update | `event.test.ts` — `POST /api/events › rejects a duplicate eventCode with 409`; `PUT /api/events/:id › rejects a duplicate eventCode with 409` |
| R3 | Tickets are a whole number | `booking.test.ts` — `POST /api/events/:id/book › rejects tickets=1.5 with 400 and leaves the seats untouched` & `rejects tickets='two' with 400 and leaves the seats untouched` |
| R4 | Tickets >= 1 | `booking.test.ts` — `POST /api/events/:id/book › rejects tickets=0 with 400 and leaves the seats untouched`, `rejects tickets=-1 with 400...`, `rejects a body without tickets with 400` |
| R5 | Tickets <= seats available | `booking.test.ts` — `POST /api/events/:id/book › rejects more tickets than are available with 409 and leaves the seats untouched`; `rejects a sold-out event with 409` |
| R6 | A rejected booking leaves seats unchanged | `booking.test.ts` — `POST /api/events/:id/book › rejects tickets=%p with 400 and leaves the seats untouched`, `rejects more tickets than are available with 409 and leaves the seats untouched`, `rejects a body without tickets with 400` |
| R7 | Past events cannot be booked | `booking.test.ts` — `POST /api/events/:id/book › rejects booking an event that already started with 409` |
| R8 | Full booking record persisted (immutable price snapshot) | `booking.test.ts` — `POST /api/events/:id/book › persists the full booking record with the price at booking time`; `keeps the booked price after the event price changes` |
| R9 | Only the owner can cancel | `booking.test.ts` — `POST /api/bookings/:id/cancel › forbids cancelling a booking that belongs to someone else` |
| R10 | Cancel only before the event currently starts | `booking.test.ts` — `POST /api/bookings/:id/cancel › checks the start time at cancel time, not at booking time`; `GET /api/bookings/me › reports canCancel false once the event has started` |
| R11 | Cancelling returns the seats | `booking.test.ts` — `POST /api/bookings/:id/cancel › marks the booking cancelled and returns the seats` |
| R12 | No double cancel, no double refund | `booking.test.ts` — `POST /api/bookings/:id/cancel › rejects a second cancel with 409 and refunds only once`; `refunds once when two cancels race` |

---

## Beyond R1–R12

| Behaviour | Test(s) |
| --------- | ------- |
| 401 / 403 on every protected route | `auth.test.ts` (`requireAuth`, `requireAdmin`), `event.test.ts` (`event endpoints require a token`, `event writes are admin only`), `booking.test.ts` (`booking endpoints require a token`) |
| Duplicate registration rejected | `auth.test.ts` — `POST /api/auth/register › rejects a duplicate email with 409` |
| `passwordHash` never serialised | `auth.test.ts` — `POST /api/auth/register › never returns the password hash` |
| Role spoofing blocked on register | `auth.test.ts` — `POST /api/auth/register › ignores a role sent in the body and always creates a normal user` |
| `/events/search` reachable (route order) | `event.test.ts` — `GET /api/events/search › is reachable instead of being swallowed by the /:id route` |
| Parallel bookings never oversell | `booking.test.ts` — `POST /api/events/:id/book › never oversells when two requests race for the last seat` |
| Parallel cancels refund once | `booking.test.ts` — `POST /api/bookings/:id/cancel › refunds once when two cancels race`; `prevents concurrent partial cancels from refunding more than booked` |
| Partial ticket cancellation | `booking.test.ts` — `POST /api/bookings/:id/cancel › supports partial cancellation and keeps remaining tickets confirmed`; invalid/over-cancel guards (`400`/`409`) |
| Admin event-wise booking roster | `booking.test.ts` — `GET /api/events/:id/bookings` (`401`/`403`/`404`/`200` attendee name + booking time, no secrets) |
| Delete blocked when any booking exists | `booking.test.ts` — `DELETE /api/events/:id with bookings › refuses to delete an event that has a booked seat with 409` & `refuses to delete an event whose only booking was cancelled` |
| Transport hardening (CORS, Helmet) | `security.test.ts` — `transport hardening` (3 tests) |
