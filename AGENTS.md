# AGENTS.md

Operational contract for anyone — human or AI — working in this repository.

**Read order:** `docs/00-assessment-analysis.md` (why) → this file (how) → `README.md` (run).
If this file and the code disagree, fix one of them. If this file and the assessment PDF disagree, **the PDF wins** and this file gets corrected.

**Status:** pre-code. Nothing is implemented. No code before the owner's go-ahead.

---

## 1. What we are building

An Event Ticket Booking System: a two-role SPA over a REST API.

- Visitors cannot browse — **every event endpoint requires login** (per the brief's "Events (Protected)").
- Authenticated users browse upcoming events, book seats, view and cancel their own bookings.
- Admins additionally create, update and delete events and add seats.
- Submission is due **today**. Optimise for a small, correct, well-tested surface over feature breadth.

---

## 2. Architecture (non-negotiable)

```
routes → controllers → services → models
```

| Layer | Owns | Must not |
|---|---|---|
| `routes/` | path, method, middleware wiring | contain logic, touch `req.body` |
| `controllers/` | validate input, call **one** service, shape the response | contain business rules, call Mongoose |
| `services/` | all business rules, all Mongoose queries | know about `req`/`res` |
| `models/` | schema, indexes, field validation | orchestrate other models |

- **There is no repository layer.** Services use Mongoose directly — explicit decision for a same-day submission.
- No cross-layer skipping. No Mongoose calls in a controller. No business logic in a route.
- Services are plain exported functions or a single object; keep them framework-free so they are unit-testable.

**Stack, locked:**

- Server: Node 22 · TypeScript · **Express 5** · Mongoose 9 · Zod 4 · `jsonwebtoken` · `bcryptjs` · `helmet` · `cors` · `express-rate-limit`
- Server dev: `jest` + `ts-jest` + `supertest` + `tsx` + ESLint + Prettier
- Client: React · TypeScript · Vite · Tailwind v4 (Vite plugin) · React Router · `fetch` (no axios, no TanStack Query) · **oxlint** for linting
- Client: **no test framework** — frontend tests are out of scope for this submission
- Express 5 propagates async errors to the error handler. **Do not add an `asyncHandler` wrapper.**

**Zod is pinned to v4** (installed `zod@^4`). Use `z.email()`, `z.coerce.number()`, and read `error.issues`. Mixing in v3 patterns (`z.string().email()`, `error.errors`) is a bug.

---

## 3. Money, time, IDs

- **Money is integer minor units (paise).** `ticketPrice`, `unitPrice`, `totalPrice` are integers. Never floats. Currency is **INR**, single currency, no conversion.
- Query filters `priceMin` / `priceMax` are also **paise**; the client converts from rupees.
- Display with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` after dividing by 100.
- **Time:** `startsAt` is a UTC `Date`. Accept ISO-8601. For a date-only `dateTo`, use end-of-day UTC.
- IDs are Mongo ObjectIds; expose them as `id` in responses, never `_id`.
- Normalise `eventCode` to uppercase and trim before storing or comparing.

---

## 4. API surface (locked)

Every route is prefixed `/api`. **Every event route requires a valid JWT.**

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/auth/register` | public | returns token + user |
| POST | `/auth/login` | public | generic failure message |
| POST | `/events` | admin | 201 |
| GET | `/events` | user | upcoming only, `startsAt` ascending |
| GET | `/events/search` | user | registered **before** `/events/:id` |
| GET | `/events/:id` | user | 404 coverage for the rest of the API |
| PUT | `/events/:id` | admin | partial body |
| DELETE | `/events/:id` | admin | 204; refused if any booking exists |
| POST | `/events/:id/book` | user | body `{ tickets }` |
| POST | `/events/:id/add-seats` | admin | body `{ seats }`; refused on past events |
| GET | `/bookings/me` | user | own bookings, `bookedAt` descending |
| POST | `/bookings/:id/cancel` | owner | checks the event's **current** start time |

**Do not rename, merge or version these paths.** Adding routes is allowed only if documented here first.

### Response shapes

```jsonc
// auth
{ "token": "…", "user": { "id": "…", "name": "…", "email": "…", "role": "user" } }

// event
{ "id": "…", "eventCode": "NOVA-2026", "name": "…", "venue": "…",
  "category": "concert", "startsAt": "2026-12-20T18:30:00.000Z",
  "ticketPrice": 250000, "seatsAvailable": 48, "soldOut": false }

// booking  (canCancel is computed server-side so the client stays dumb)
{ "id": "…", "tickets": 2, "unitPrice": 250000, "totalPrice": 500000,
  "bookedAt": "2026-12-13T09:12:00.000Z", "status": "confirmed", "canCancel": true,
  "event": { "id": "…", "eventCode": "NOVA-2026", "name": "…", "venue": "…",
             "category": "concert", "startsAt": "2026-12-20T18:30:00.000Z" } }
```

---

## 5. Error contract

**Every error response is exactly this shape:**

```json
{ "message": "A specific, human-readable sentence." }
```

No `error` key, no `code`, no `stack`, no `details` array. `message` must be specific enough to act on ("Event code NOVA-2026 already exists", not "Bad request"). Zod failures collapse to one `message`: the first issue rendered as `<field>: <problem>`.

| Status | Use for |
|---|---|
| 400 | malformed / missing / mistyped input |
| 401 | missing, malformed or expired token |
| 403 | authenticated but not allowed (not admin, not the booking owner) |
| 404 | resource or malformed id not found |
| 409 | business-state conflict (duplicate code, started event, insufficient seats, already cancelled, event has bookings) |

**Guard precedence — evaluate in this order, always:** `401 → 403 → 404 → 400 (payload) → 409 (state)`.
Tests assert the status, so the order must be deterministic.

---

## 6. Data model

**User** — `name`, `email` (unique, lowercase, trimmed), `passwordHash`, `role: 'user' | 'admin'`, timestamps.
Never return `passwordHash`. bcrypt cost 10.

**Event** — `eventCode` (unique index, uppercase, `^[A-Z0-9-]{3,24}$`), `name`, `venue`, `category` (`concert|conference|sports|theatre`), `startsAt`, `ticketPrice` (integer ≥ 0, paise), `seatsAvailable` (integer ≥ 0), timestamps.
Indexes: `{ eventCode: 1 }` unique, `{ startsAt: 1 }`, `{ category: 1 }`. `soldOut` is derived, never stored.

**Booking** — `userId`, `eventId`, `tickets`, `unitPrice`, `totalPrice`, `bookedAt`, `status: 'confirmed' | 'cancelled'`, `cancelledAt?`, timestamps.
Indexes: `{ userId: 1, bookedAt: -1 }`, `{ eventId: 1 }`.

**No event snapshot on the booking** — explicit decision. Reads populate the live event. This is safe because deleting an event with any booking is refused.

---

## 7. The twelve business rules, and where each is enforced

| # | Rule | Enforced by |
|---|---|---|
| R1 | Event code unique | uppercase normalisation + unique index |
| R2 | Duplicate rejected on create **and** update | catch Mongo `11000` → 409 |
| R3 | Tickets are a whole number | Zod `int()` |
| R4 | Tickets ≥ 1 | Zod `min(1)` |
| R5 | Tickets ≤ seats available | atomic write filter `seatsAvailable: { $gte: tickets }` |
| R6 | Rejection leaves seats unchanged | no write occurs unless the filter matched |
| R7 | Past events cannot be booked | filter `startsAt: { $gt: now }` |
| R8 | Full booking record persisted | service inserts all fields |
| R9 | Only the owner can cancel | query includes `userId` |
| R10 | Cancel only before the event **currently** starts | event fetched at cancel time |
| R11 | Cancel returns seats | `$inc` after a successful status flip |
| R12 | No double cancel, no double refund | atomic status flip; refund only if the flip matched |

### The one rule that cannot be broken

**Never read-modify-write seats.** Always:

```ts
Event.findOneAndUpdate(
  { _id, startsAt: { $gt: new Date() }, seatsAvailable: { $gte: tickets } },
  { $inc: { seatsAvailable: -tickets } },
  { new: true },
)
```

A pre-flight `findById` is allowed **only to choose the right error message** (404 vs 409 started vs 409 insufficient). Correctness rests on the filter above. If the write returns `null`, respond 409 and create no booking. If the booking insert then fails, `$inc` the seats back (best effort) and log.

**Cancel** flips the booking first, then refunds:

```ts
const cancelled = await Booking.findOneAndUpdate(
  { _id, userId, status: 'confirmed' },
  { $set: { status: 'cancelled', cancelledAt: new Date() } },
  { new: true },
)
if (!cancelled) → 409   // already cancelled, or lost the race
await Event.updateOne({ _id: cancelled.eventId }, { $inc: { seatsAvailable: cancelled.tickets } })
```

---

## 8. Auth

- `Authorization: Bearer <jwt>`; payload `{ sub, role }`; 24 h expiry; **no refresh tokens**.
- Token kept in memory + `localStorage` in the client. XSS trade-off documented in the README.
- `POST /auth/login` always returns `401 { "message": "Invalid email or password" }` for both unknown email and wrong password.
- `middleware/auth.ts` verifies and sets `req.user = { id, role }`; `middleware/requireAdmin.ts` returns 403.
- Admin is created only by `npm run seed:admin` (idempotent upsert from `ADMIN_*` env). Public registration always creates `user` — a `role` field in the register body is ignored.

---

## 9. Testing

- **Every one of R1–R12 has at least one named test.** There is no numeric coverage gate; there is a rule-coverage gate.
- Integration tests with Supertest against the real Express app; unit tests for pricing and pure rules.
- Tests run against a **real MongoDB test database** via `MONGODB_URI_TEST`. No in-memory server, no fallback. Fail fast with a clear message if it is unset.
- `tests/setup.ts`: connect once, wipe all collections `afterEach`, disconnect `afterAll`.
- `npm test` runs Jest with `--runInBand` on purpose: every file shares the same database and wipes it after each test, so parallel files would race.
- Required beyond R1–R12: 401/403 on every protected route, duplicate registration, password hash never serialised, `/events/search` reachable (route-order proof), and two concurrency tests — parallel bookings never oversell; parallel cancels refund once.
- **Frontend has no tests.** Do not add a client test framework.

---

## 10. TDD protocol and commits

Each behaviour lands as a triad:

```
test(<scope>): describe the behaviour that must fail   ← red
feat(<scope>): make it pass                            ← green
refactor(<scope>): tidy, behaviour unchanged            ← optional
```

- A `feat` commit without its preceding `test` commit is a process violation.
- Commit small, often, in the imperative mood. History is part of the assessment.
- **Every AI-assisted commit** ends with a blank line and:

```
Co-authored-by: OpenCode <AI@users.noreply.github.com>
```

- Commit bodies may note what the AI did vs what was changed by hand.

---

## 11. Out of scope — do not build

Repository layer · frontend tests · refresh tokens · pagination · soft deletes · per-user ticket caps · event snapshots on bookings · currency conversion · image uploads · i18n · **formal accessibility audit** · **formal motion audit** · GraphQL · Docker · microservices.

Baseline UI hygiene still applies (native elements, labelled inputs, visible `:focus-visible`) — but do not spend time on audits or animation libraries.

---

## 12. Definition of done

- [ ] Tests exist for the behaviour and fail without the implementation
- [ ] Every rule touched by the change is covered by a named test
- [ ] `npm test` green in `server/`
- [ ] `npm run typecheck` and `npm run lint` clean in `server/` and `client/`
- [ ] Error responses use `{ message }` and the documented status code
- [ ] No Mongoose call outside `services/` and `models/`
- [ ] README updated if the API or a setup step changed
- [ ] Commit carries the co-author trailer

---

## 13. Repository hygiene

- **Never commit:** `.env`, `skillss/`, `pdf_text.txt`, `node_modules/`, `dist/`, `coverage/`.
- **Always commit:** `prompts/` (verbatim AI history), `docs/`, source, tests, `README.md`.
- `prompts/` must hold **raw, unedited, unsummarised** session history. Summarised or converted history is an automatic rejection. Redact only credentials and personal paths.
- `.env.example` is the only env file in git.
- Never invent a business rule. If the brief is silent, record the decision in `docs/00-assessment-analysis.md` before coding it.

---

## 14. Commands (once scaffolded)

```bash
# server
cd server && npm install
cp .env.example .env          # then fill MONGODB_URI, MONGODB_URI_TEST, JWT_SECRET
npm run dev                   # tsx watch, http://localhost:4000
npm run seed:admin            # creates the admin from ADMIN_* env
npm test                      # jest + supertest against MONGODB_URI_TEST
npm run typecheck
npm run lint

# client
cd client && npm install
cp .env.example .env          # VITE_API_URL=http://localhost:4000/api
npm run dev                   # vite, http://localhost:5173
npm run build
npm run typecheck
npm run lint                  # oxlint
```
