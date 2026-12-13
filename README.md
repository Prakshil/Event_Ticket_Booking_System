# Event Ticket Booking System

A two-role (user / admin) booking app for events: browse upcoming events, book seats, cancel
bookings; admins manage events and seat inventory.

Monorepo with two independent packages:

| Folder    | What it is                                            |
| --------- | ----------------------------------------------------- |
| `server/` | REST API — Node 22 · TypeScript · Express 5 · Mongoose |
| `client/` | SPA — React 19 · TypeScript · Vite · Tailwind v4       |

The full engineering contract (architecture, API surface, error contract, data model, business
rules R1–R12, TDD protocol) lives in [`AGENTS.md`](./AGENTS.md). Decisions and their rationale
live in [`docs/00-assessment-analysis.md`](./docs/00-assessment-analysis.md).

---

## Prerequisites

- Node >= 22
- npm >= 10
- A running MongoDB instance (local or Atlas) — **two** databases: one for the app, one for tests

---

## Setup

### Server

```bash
cd server
npm install
cp .env.example .env      # then fill in the values below
npm run seed:admin        # creates the admin account from ADMIN_* env vars
npm run seed:demo         # optional: seeds 5 demo users (Demo@1234), 16 events & sample bookings
npm run dev               # http://localhost:4000
```

### Client

```bash
cd client
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:4000/api
npm run dev               # http://localhost:5173
```

### Environment variables

`server/.env`

| Variable           | Purpose                                                    |
| ------------------ | ---------------------------------------------------------- |
| `PORT`             | API port, default `4000`                                    |
| `MONGODB_URI`      | Application database                                        |
| `MONGODB_URI_TEST` | **Separate** database used by the test suite               |
| `JWT_SECRET`       | Signing key for access tokens                               |
| `JWT_EXPIRES_IN`   | Token lifetime, default `24h`                               |
| `ADMIN_NAME`       | Seeded admin display name                                   |
| `ADMIN_EMAIL`      | Seeded admin email                                          |
| `ADMIN_PASSWORD`   | Seeded admin password                                       |
| `CLIENT_ORIGIN`    | Allowed CORS origin, default `http://localhost:5173`        |

`client/.env`

| Variable       | Purpose                          |
| -------------- | -------------------------------- |
| `VITE_API_URL` | Base URL of the REST API         |

`.env` files are git-ignored. `.env.example` is the only env file in version control.

---

## Scripts

### `server/`

| Command               | Does                                             |
| --------------------- | ------------------------------------------------ |
| `npm run dev`         | tsx watch on `src/server.ts`                     |
| `npm run build`       | Compile to `dist/`                                |
| `npm start`           | Run the compiled build                            |
| `npm test`            | Jest + Supertest against `MONGODB_URI_TEST`       |
| `npm run typecheck`   | `tsc --noEmit`                                    |
| `npm run lint`        | ESLint                                            |
| `npm run format`      | Prettier                                          |
| `npm run seed:admin`  | Idempotent admin upsert from `ADMIN_*` env        |
| `npm run seed:demo`   | Seed 5 demo users, 16 events & sample bookings   |

Tests run with `--runInBand` on purpose: they share one real database and wipe it after each
test, so parallel test files would race.

### `client/`

| Command             | Does                          |
| ------------------- | ----------------------------- |
| `npm run dev`       | Vite dev server               |
| `npm run build`     | Type-check + production build |
| `npm run typecheck` | `tsc -b`                      |
| `npm run lint`      | oxlint                        |
| `npm run preview`   | Serve the production build    |

---

## Conventions worth knowing before reading the code

- **Money is an integer number of rupees.** `price`, `unitPrice`, `totalPrice` are integers, never floats. Currency is INR; the UI formats amounts with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.
- **Errors are always `{ "message": "…" }`.** Status codes are limited to 400 / 401 / 403 / 404 / 409,
  evaluated in that precedence order.
- **Every event endpoint requires a valid JWT.** There is no anonymous browsing.
- **Seat counts are never read-modify-written.** Booking uses a single conditional
  `findOneAndUpdate` with `seatsAvailable: { $gte: tickets }`; cancellation flips the booking
  status atomically *before* refunding seats.
- **IDs are exposed as `id`**, never `_id`.
- **There is no repository layer.** Services call Mongoose directly — a deliberate trade-off for a
  same-day submission.

---

## API

Every route is prefixed with `/api`. See [`AGENTS.md` §4](./AGENTS.md) for the locked route table,
response shapes and the error contract.

| Method | Path                     | Access |
| ------ | ------------------------ | ------ |
| POST   | `/auth/register`         | public |
| POST   | `/auth/login`            | public |
| GET    | `/events`                | user   |
| GET    | `/events/search`         | user   |
| GET    | `/events/:id`            | user   |
| POST   | `/events`                | admin  |
| PUT    | `/events/:id`            | admin  |
| DELETE | `/events/:id`            | admin  |
| POST   | `/events/:id/book`       | user   |
| POST   | `/events/:id/add-seats`  | admin  |
| GET    | `/events/:id/bookings`   | admin  |
| GET    | `/bookings/me`           | user   |
| POST   | `/bookings/:id/cancel`   | owner  |

---

## Key design decisions

- **Login-first access:** Every `/api/events` and `/api/bookings` route requires a valid JWT; only registration and login are public.
- **No read-modify-write on seats:** Booking uses an atomic conditional `findOneAndUpdate` (`dateTime > now` and `seatsAvailable >= tickets`) with best-effort seat restoration if inserting the booking fails; cancellation flips `status: 'confirmed' → 'cancelled'` (or atomically decrements remaining `tickets` on partial cancellation) before refunding seats.
- **Live event reference on bookings:** Bookings store `unitPrice` and `totalPrice` at booking time, while `GET /bookings/me` and `POST /bookings/:id/cancel` read the live event so `canCancel` always reflects the event's current start time. Deleting an event with any booking (confirmed or cancelled) is refused with `409`.
- **Immutable seats on `PUT /events/:id`:** Updating an event rejects past dates and ignores/omits `seatsAvailable`; adding seats is exclusively handled by `POST /events/:id/add-seats` (and refused on past events).
- **Direct Mongoose in services:** Deliberate same-day trade-off — `routes → controllers → services → models`, with no extra repository abstraction.

---

## Testing

Integration tests exercise the real Express app through Supertest against a real MongoDB test
database (`MONGODB_URI_TEST`). There is no in-memory Mongo and no fallback: if `MONGODB_URI_TEST`
is unset the suite fails fast.

Coverage is measured by **business rules, not percentages** — each of R1–R12 in `AGENTS.md` has at
least one named test, plus auth guards on every protected route, transport hardening checks, and
two concurrency tests (no overselling under parallel bookings, single refund under parallel cancels).

```bash
cd server && npm test
```

Latest run: **4 test suites passed, 110 tests passed**. See [`docs/test-report/README.md`](./docs/test-report/README.md) and [`docs/test-report/jest-output.txt`](./docs/test-report/jest-output.txt).

---

## Screenshots

_Pending capture — run both apps locally and add the PNGs below under `docs/screenshots/`._

| Screen       | File                                  |
| ------------ | ------------------------------------- |
| Login        | `docs/screenshots/login.png`          |
| Events list  | `docs/screenshots/events.png`         |
| Booking      | `docs/screenshots/booking.png`        |
| My bookings  | `docs/screenshots/my-bookings.png`    |
| Admin events | `docs/screenshots/admin.png`          |

---

## Security notes

- Passwords are hashed with bcrypt (cost 10) and `passwordHash` is never serialised.
- Access tokens are 24 h JWTs sent as `Authorization: Bearer <token>`; there are no refresh tokens.
- The client keeps the token in memory and mirrors it to `localStorage` so a page reload keeps the
  session. **Trade-off:** `localStorage` is readable by any script running on the page, so an XSS
  hole becomes session theft. A production build would use an `HttpOnly` cookie with CSRF
  protection or a short-lived in-memory token plus refresh rotation. For this assessment the
  simpler option is chosen deliberately.
- `helmet` sets baseline response headers and `express-rate-limit` throttles the auth endpoints.

---

## My AI Usage

_Raw, unedited session histories are stored under `prompts/`._

### Tools used

_To be filled in by the author._

### How I used them

_To be filled in by the author._

### Reflection

_To be filled in by the author._
