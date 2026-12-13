# AGENTS.md

Operational contract for anyone — human or AI — working in this repository.

**Read order:** `docs/00-assessment-analysis.md` (why) → this file (how) → `README.md` (run).
If this file and the code disagree, fix one of them. If this file and the assessment PDF disagree, **the PDF wins** and this file gets corrected.

**Status:** backend implemented and green (110 tests); client implemented (typecheck, oxlint, and Vite build clean). Phase 7 docs updated; live browser verification/screenshots and `prompts/` exports pending.

---

## 0. Working agreement

Standing rules for every AI session in this repo. They apply to the whole project.

1. **TDD, and stop at red.** For backend work: write the failing tests first, run them, show the output, then **stop**. Do not implement until the owner explicitly asks for green.
2. **Layered, SOLID code.** Routes wire things up, controllers handle HTTP, services hold business rules, models hold data. Small functions, clear names, comments that explain *why*.
3. **One error shape.** `{ "message": "…" }` with 400 / 401 / 403 / 404 / 409 only.
4. **The AI never commits.** No `git commit`, `git add`, `git tag`, no history rewriting. Leave the work in the working tree; the owner reads the diff and commits.
5. **No unrequested libraries or features.** No new dependency, route or "nice to have" that the owner did not ask for.
6. **Some files are the owner's.** When the owner says a file is theirs, do not create, edit or rewrite it — read it and work around it. Owner-owned right now: `server/src/validators/event.validator.ts`.
7. **Explain every change in a few lines**, in words the owner can defend in an interview: what changed, and why that way.

Settled decisions restated here: `PUT /events/:id` never changes seats (`add-seats` does); past events cannot be booked and cannot receive seats; an event with **any** booking cannot be deleted; all timestamps are stored in UTC; money is integer rupees; the plan and the exact step-by-step prompts live in [`prompts/00-prompt-plan.md`](./prompts/00-prompt-plan.md).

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

- **Money is an integer number of rupees.** `price`, `unitPrice`, `totalPrice` are integers. Never floats, never paise, no conversion layer. Currency is fixed to **INR**.
- Query filters `priceMin` / `priceMax` are in the same integer rupees — no unit change between request, storage and response.
- Display with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`.
- **Time:** `dateTime` is a UTC `Date`. Accept ISO-8601. For a date-only `dateTo`, use end-of-day UTC.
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
| GET | `/events` | user | upcoming only, `dateTime` ascending |
| GET | `/events/search` | user | registered **before** `/events/:id` |
| GET | `/events/:id` | user | 404 coverage for the rest of the API |
| PUT | `/events/:id` | admin | partial body |
| DELETE | `/events/:id` | admin | 204; refused if any booking exists |
| POST | `/events/:id/book` | user | body `{ tickets }` |
| POST | `/events/:id/add-seats` | admin | body `{ seats }`; refused on past events |
| GET | `/events/:id/bookings` | admin | attendee name, tickets, bookedAt, status |
| GET | `/bookings/me` | user | own bookings, `bookedAt` descending |
| POST | `/bookings/:id/cancel` | owner | optional `{ tickets }` (defaults to all remaining); checks the event's **current** start time |

**Do not rename, merge or version these paths.** Adding routes is allowed only if documented here first.

### Response shapes

```jsonc
// auth
{ "token": "…", "user": { "id": "…", "name": "…", "email": "…", "role": "user" } }

// event
{ "id": "…", "eventCode": "NOVA-2026", "name": "…", "venue": "…",
  "category": "concert", "dateTime": "2026-12-20T18:30:00.000Z",
  "price": 2500, "seatsAvailable": 48, "soldOut": false }

// booking  (canCancel is computed server-side so the client stays dumb)
{ "id": "…", "tickets": 2, "unitPrice": 2500, "totalPrice": 5000,
  "bookedAt": "2026-12-13T09:12:00.000Z", "status": "confirmed", "canCancel": true,
  "event": { "id": "…", "eventCode": "NOVA-2026", "name": "…", "venue": "…",
             "category": "concert", "dateTime": "2026-12-20T18:30:00.000Z" } }

// admin event booking roster (GET /events/:id/bookings)
[{ "id": "…", "attendeeName": "…", "tickets": 2,
   "bookedAt": "2026-12-13T09:12:00.000Z", "status": "confirmed" }]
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

**Event** — `eventCode` (unique index, uppercase, `^[A-Z0-9-]{3,24}$`), `name`, `venue`, `category` (`concert|conference|sports|theatre`), `dateTime`, `price` (integer ≥ 0, rupees), `seatsAvailable` (integer ≥ 0), timestamps.
Indexes: `{ eventCode: 1 }` unique, `{ dateTime: 1 }`, `{ category: 1 }`. `soldOut` is derived, never stored.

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
| R7 | Past events cannot be booked | filter `dateTime: { $gt: now }` |
| R8 | Full booking record persisted | service inserts all fields |
| R9 | Only the owner can cancel | query includes `userId` |
| R10 | Cancel only before the event **currently** starts | event fetched at cancel time |
| R11 | Cancel returns seats | `$inc` after a successful status flip |
| R12 | No double cancel, no double refund | atomic status flip; refund only if the flip matched |

### The one rule that cannot be broken

**Never read-modify-write seats.** Always:

```ts
Event.findOneAndUpdate(
  { _id, dateTime: { $gt: new Date() }, seatsAvailable: { $gte: tickets } },
  { $inc: { seatsAvailable: -tickets } },
  { new: true },
)
```

A pre-flight `findById` is allowed **only to choose the right error message** (404 vs 409 started vs 409 insufficient). Correctness rests on the filter above. If the write returns `null`, respond 409 and create no booking. If the booking insert then fails, `$inc` the seats back (best effort) and log.

**Cancel** updates the booking atomically first, then refunds seats:

```ts
// Partial cancel (ticketsToCancel < booking.tickets):
const updated = await Booking.findOneAndUpdate(
  { _id, userId, status: 'confirmed', tickets: { $gt: ticketsToCancel } },
  { $inc: { tickets: -ticketsToCancel, totalPrice: -(unitPrice * ticketsToCancel) } },
  { returnDocument: 'after' },
)
// Full cancel (ticketsToCancel === booking.tickets):
const cancelled = await Booking.findOneAndUpdate(
  { _id, userId, status: 'confirmed', tickets: ticketsToCancel },
  { $set: { status: 'cancelled', cancelledAt: new Date() } },
  { returnDocument: 'after' },
)
if (!updatedOrCancelled) → 409   // already cancelled, count changed, or lost the race
await Event.updateOne({ _id: eventId }, { $inc: { seatsAvailable: ticketsToCancel } })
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

## 10. TDD protocol

Each behaviour lands as a triad, and the owner commits each step:

```
test(<scope>): describe the behaviour that must fail   ← red   (AI writes tests, runs them, stops)
feat(<scope>): make it pass                            ← green (only after the owner says so)
refactor(<scope>): tidy, behaviour unchanged            ← optional
```

- A `feat` commit without its preceding `test` commit is a process violation.
- Commit small, often, in the imperative mood. History is part of the assessment.
- **The AI never runs `git commit`.** The owner reviews the diff, runs the app, and commits.
- When the owner commits, the message carries two blank lines and then the trailer:

```
feat: add ticket booking and cancellation

OpenCode generated the implementation; I reviewed and tested it.


Co-authored-by: OpenCode <opencode@ai.invalid>
```

- The middle line must be true for that specific commit (who drafted, who fixed, what was verified).
- Trailer is omitted only when no AI helped with that commit.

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
- [ ] The owner's commit carries the co-author trailer when AI helped

---

## 13. Repository hygiene

- **Never commit:** `.env`, `pdf_text.txt`, the assessment PDF, `node_modules/`, `dist/`, `coverage/`.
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
## Workflow
- TDD: for backend features, write failing tests first and stop. Implement only after I say so.
- Don't change a test just to make it pass. If a test is wrong, explain why first.
- Don't commit or push. I review and commit myself.
- Don't rewrite files I say are mine.
- After each task, list the changed files, how to run them, and why you did it that way.

## Code
- Follow SOLID. Routes wire, controllers handle HTTP, services hold business rules,
  models hold data. Services use Mongoose directly (no repository layer).
- Small functions, clear names, comments that explain why.
- Don't add features or libraries I didn't ask for.
- Never write secrets into code, tests or commits.

## Decisions
- All event and booking endpoints need login. Event writes and add-seats need admin.
- Errors: { "message": "..." } with 400, 401, 403, 404 or 409.
- Currency is INR, stored as integer rupees (not paise — see §3).
- PUT can't change seats or set a past date. Past events can't be booked or get seats.
- Deleting an event with any booking is rejected.
- Seat changes use atomic conditional updates.
- Cancellation checks the event's current start time.
- Tests use the real MongoDB database in MONGODB_URI_TEST.