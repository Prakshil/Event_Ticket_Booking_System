# Event Ticket Booking System — Assessment Analysis

> **Status: backend and frontend implemented; Phase 7 docs/test-report updated.** See §7 for what remains (screenshots + `prompts/` exports + owner commits).
> Companion document: `AGENTS.md` (operational contract). If they disagree, `AGENTS.md` is the working rule; if either disagrees with the PDF, the PDF wins.

---

## 0. Repo state

| Item | Finding |
|---|---|
| Brief | `Event Ticket Booking System Incubyte Assessment.pdf` (4 pages) → extracted text in `pdf_text.txt` |
| Skills | `skillss/` — 12 markdown files, no `references/` or `scripts/` directories |
| Scaffold | `template.py` existed but **had not been run**. Now executed; 49 empty files/directories created. |
| Git | branch `main`, one commit per TDD step (see `git log`), no remote yet |
| Deadline | Same-day submission. Scope is deliberately trimmed (see §5). |

### template.py review

**Verdict: sound.** Idempotent (`if not path.exists()`), never overwrites, creates parents, single-purpose. Two gaps:

1. **`.gitignore` was too thin.** It only had `node_modules/`, `.env`, `dist/`, `coverage/` — so `skillss/` and `pdf_text.txt` would have been committed. **Patched** to also ignore `skillss/`, `pdf_text.txt`, logs, `.vite/`, `*.tsbuildinfo`, `.env.test`, editor and OS files.
2. **No build-config files.** The template lists source files only. Phase 0 still needs: `server/package.json`, `tsconfig.json`, `jest.config.ts`, `client/package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, plus `server/src/types/express.d.ts` (to type `req.user`) and `server/src/middleware/validate.ts` (one Zod helper instead of repeating parse code in five controllers).

The template's folder shape is adopted as-is otherwise. **No repository layer** — `services/` talk to `models/` directly, which the template already reflects.

---

## 1. Skills: what is used for this submission

| File | Verdict |
|---|---|
| `backendarchitect.md` | **Primary backend doctrine**, amended: the "Routes → Controllers → Services → **Repositories**" chain collapses to **no repository layer** (owner's call, same-day scope). Prisma → Mongoose; Sentry → structured `console` logging. |
| `design_patternbackend.md` | **Use.** `ApiError`, JWT verification, RBAC, central error handler, rate limiting. Next/Supabase examples translated to Express 5 + Mongoose. |
| `backend.md` | **Trim to ~25%.** Keep API design, RBAC, validation, testing. Drop Kafka, mesh, CQRS, multi-cloud. |
| `frontend.md` | **Fork.** Keep anti-slop typography, single accent, interaction-state matrix, form rules. Drop Next/RSC, Framer Motion, shadcn, Phosphor. |
| `design-frontend.md` | **Use as-is.** DFII scoring and the mandatory aesthetic-direction phase. |
| `frontend-design.md` | **Use as-is.** Plan → critique → build; copywriting rules. |
| `agency-grid-layout-minimal.md` | **Adopt** as the public visual direction; admin screens get a strict variant of the same tokens. |
| `improve.md` | **Phase 7**, read-only self-audit. Principles only (its `references/` are missing). |
| `accessiblity.md` | **Deferred.** No formal audit this submission. Baseline hygiene only: native elements, labelled inputs, visible focus. |
| `animate.md` | **Deferred.** No motion audit, no animation library. CSS transitions only. |
| `build-threejs-scroll-worlds.md` | **Excluded.** Wrong medium, perf risk. |
| `create-game-vfx.md` | **Excluded.** Out of scope. |

**Deferred, not deleted.** The two design docs and the a11y/motion skills come back after submission if the repo continues.

**Project skills:** skipped for time. The decisions they would have captured live in `AGENTS.md` instead, which is a single source of truth rather than three files.

---

## 2. Requirement checklist

### Process and deliverables

- [x] P1 tests written before implementation, Red → Green → Refactor visible in history
- [x] P2 **every business rule R1–R12 covered by a named test** (no numeric coverage gate)
- [x] P3 clean code, meaningful names, comments where intent is not obvious
- [x] P4 frequent, descriptive commits
- [x] P5 `Co-authored-by:` trailer on **every** AI-assisted commit
- [x] P6 README: explanation + backend and frontend setup/run
- [ ] P7 README: screenshots
- [x] P8 README: test report
- [ ] P9 README: **"My AI Usage"** section (tools, how, reflection — headings ready for author)
- [ ] P10 `prompts/` — raw, unedited, unsummarised history for every session
- [ ] P11 public repo link or verified git bundle
- [ ] P12 *(optional)* live deployment

### Backend

- [x] B1 Node + TS + Express 5 REST — [x] B2 real MongoDB via Mongoose — [x] B3 register + login — [x] B4 JWT on protected routes — [x] B5 bcrypt, hash never serialised — [x] B6 `admin` vs `user`

### Endpoints (all event routes require login)

- [x] E1 `POST /api/auth/register` — [x] E2 `POST /api/auth/login`
- [x] E3 `POST /api/events` (admin) — [x] E4 `GET /api/events` — [x] E5 `GET /api/events/search` — [x] E12 `GET /api/events/:id` — [x] E6 `PUT /api/events/:id` (admin) — [x] E7 `DELETE /api/events/:id` (admin)
- [x] E8 `POST /api/events/:id/book` — [x] E9 `POST /api/events/:id/add-seats` (admin, not on past events) — [x] E13 `GET /api/events/:id/bookings` (admin) — [x] E10 `GET /api/bookings/me` — [x] E11 `POST /api/bookings/:id/cancel` (owner, supports partial `{ tickets }`)

### Models

- [x] M1 `_id` — [x] M2 `eventCode` unique — [x] M3 `name` — [x] M4 `venue` — [x] M5 `category` — [x] M6 `dateTime` - [x] M7 `price` — [x] M8 `seatsAvailable`
- [x] M9 `userId` — [x] M10 `eventId` — [x] M11 `tickets` — [x] M12 `unitPrice` + `totalPrice` — [x] M13 `bookedAt` — [x] M14 `status`

### Business rules

- [x] R1 code unique — [x] R2 rejected on create **and** update — [x] R3 whole number — [x] R4 ≥ 1 — [x] R5 ≤ seats available — [x] R6 rejection leaves seats **unchanged** — [x] R7 no booking after start — [x] R8 full record persisted — [x] R9 owner only — [x] R10 only before start (current start time) — [x] R11 returns seats — [x] R12 no double cancel / no double refund

### Frontend

- [x] F1 React + TS + Vite — [x] F2 Tailwind — [x] F3 register — [x] F4 login — [x] F5 upcoming events — [x] F6 search/filter — [x] F7 book with quantity — [x] F8 disabled when sold out — [x] F9 disabled when started — [x] F10 My Bookings — [x] F11 cancel only when possible — [x] F12/F13/F14/F15 admin create/update/delete/add-seats — [x] F16 appealing + responsive — [x] F17 loading/empty/error states — [x] F18 baseline a11y hygiene (not an audit)

---

## 3. What / How / When

**What** — a login-first, two-role SPA: users browse upcoming events, book seats, view and cancel their own bookings; admins manage the catalogue and capacity.

**How** — React SPA → typed `fetch` client → Express 5 `routes → controllers → services → models` → Mongoose → MongoDB. JWT identifies the actor and role. No repository layer.

**When** — every mutation is guarded by a precondition, evaluated in a fixed order, and every seat change is one atomic conditional write.

### Lifecycles

```
Event:    created ──► started (dateTime passes)      add-seats: refused once started
          └────────► deleted (only when it has zero bookings, confirmed or cancelled)

Booking:  none ──► confirmed ──► cancelled (terminal)
          book: atomic $inc on seats
          cancel: status flips first, seats refunded second
```

### Endpoint contract

| # | Endpoint | Access | Guards, in order | Success |
|---|---|---|---|---|
| E1 | `POST /auth/register` | public | 400 body → 409 email exists | 201 token + user |
| E2 | `POST /auth/login` | public | 400 body → 401 generic | 200 token + user |
| E3 | `POST /events` | admin | 401 → 403 → 400 → 409 duplicate code | 201 event |
| E4 | `GET /events` | user | 401 | 200 upcoming, ascending |
| E5 | `GET /events/search` | user | 401 → 400 bad param | 200 array |
| E12 | `GET /events/:id` | user | 401 → 404 | 200 event |
| E6 | `PUT /events/:id` | admin | 401 → 403 → 404 → 400 → 409 duplicate code | 200 event |
| E7 | `DELETE /events/:id` | admin | 401 → 403 → 404 → 409 has bookings | 204 |
| E8 | `POST /events/:id/book` | user | 401 → 404 → 400 tickets → 409 started → 409 insufficient | 201 booking |
| E9 | `POST /events/:id/add-seats` | admin | 401 → 403 → 404 → 400 seats → 409 started | 200 event |
| E10 | `GET /bookings/me` | user | 401 | 200 own bookings |
| E11 | `POST /bookings/:id/cancel` | owner | 401 → 404 → 403 not owner → 409 already cancelled → 409 started | 200 booking |

### Where each rule is enforced

| Rule | Mechanism |
|---|---|
| R1/R2 unique code | uppercase normalisation + unique index; Mongo `11000` → 409, on create **and** update |
| R3/R4 whole ≥ 1 | Zod `z.number().int().min(1)`; reject before any write |
| R5/R6 seats unchanged on failure | `findOneAndUpdate` filter `{ seatsAvailable: { $gte: tickets } }`; no match → 409, no booking created |
| R7 no past booking | same filter includes `dateTime: { $gt: now }` |
| R8 full record | service inserts all M9–M14 fields |
| R9/R10 owner + before start | cancel fetches the event's **current** `dateTime`, then filters `{ _id, userId, status: 'confirmed' }` |
| R11 refund once | `$inc` seats only after the status flip returned a document |
| R12 no double cancel | the conditional flip matches nothing on the second call → 409 |

**Non-negotiable:** no read-modify-write on `seatsAvailable`. A pre-read is allowed for error classification only; the write filter is the source of truth.

### Error contract

`{ "message": "specific sentence" }` — nothing else. 400 · 401 · 403 · 404 · 409. Precedence always `401 → 403 → 404 → 400 → 409`.

---

## 4. Decisions (final)

| # | Decision |
|---|---|
| D1 | **Every event endpoint requires login**, per the PDF's "Events (Protected)". Login-first app. |
| D2 | Admin exists only via `npm run seed:admin` (`ADMIN_*` env, idempotent upsert). Public register always creates `user`; a `role` in the body is ignored. |
| D3 | "Upcoming" = `dateTime > now`, strictly. Sold-out events **are listed**, flagged `soldOut: true`. Sorted ascending. |
| D4 | Search params: `name`, `venue`, `category`, `priceMin`, `priceMax`, `dateFrom`, `dateTo`. Case-insensitive partial text; inclusive ranges; upcoming only; empty result = `200 []`. |
| D5 | **INR**, money as integer rupees everywhere, including filters. No unit change between request, storage and response. |
| D6 | Booking stores **only** `unitPrice` and `totalPrice` — no event snapshot. Reads populate the live event. Cancel checks the event's **current** `dateTime`. |
| D7 | Atomic conditional `$inc` for seats; atomic status flip for cancel. |
| D8 | Errors are **`{ "message": "…" }` only**. Status codes carry the machine-readable meaning. |
| D9 | `DELETE /events/:id` is refused with 409 when **any** booking exists (confirmed or cancelled). |
| D10 | `PUT /events/:id` accepts a partial body; `seatsAvailable` is **not** editable through it; a past `dateTime` is rejected. |
| D11 | `Bearer` JWT, 24 h, no refresh, memory + `localStorage`; helmet, CORS, auth rate limiting. |
| D12 | Tests use a **real MongoDB test database** via `MONGODB_URI_TEST`; no in-memory server, no fallback. |
| D13 | Zod + React Router + Tailwind v4. **No frontend tests.** |
| D14 | Fixed category enum: `concert | conference | sports | theatre`, normalised lowercase. |
| D15 | **No coverage percentage gate.** Every rule R1–R12 must have a named test. |
| D16 | `Co-authored-by: OpenCode <AI@users.noreply.github.com>` |
| D17 | **`skillss/` is not committed**; also ignored: `pdf_text.txt`. |
| D18 | Register returns a token, so the SPA lands on the dashboard directly. |
| D19 | **No repository layer.** Services use Mongoose directly. |
| D20 | **No accessibility audit, no motion audit.** Baseline UI hygiene only. |
| D21 | `add-seats` is refused on past events (409). |
| D22 | **Mongoose 9, not 8.** The `mongodb` driver under Mongoose 8 carries open advisories (SRV redirect, reply cross-talk) that are only patched from driver 7.8. The 8.x line cannot take that driver, so the major was bumped. The APIs this app uses are unchanged. |

Defaults applied silently: price may be `0`; new-event seats ≥ 0; no per-user ticket cap; no pagination; no soft deletes; no image uploads; no currency conversion.

---

## 5. Build order (same-day)

Each phase ends green and committed. Every feature is a `test → feat` pair (plus optional `refactor`), each commit carrying the trailer.

| Phase | Work | Exit | Time |
|---|---|---|---|
| **0** | Config files the template omits: both `package.json`, both `tsconfig.json`, `jest.config.ts`, `vite.config.ts`, `index.html`, `main.tsx`, `App.tsx`, `index.css`, `types/express.d.ts`, `validate.ts`, `.env.example` contents. First commit dated today. | `npm test` runs; `GET /api/health` exists because its test came first | 45 m |
| **1** | `tests/setup.ts` against `MONGODB_URI_TEST`; User/Event/Booking schemas + indexes; Zod validators. | Models persist; unique index proven | 45 m |
| **2** | Register, login, sign/verify, `auth`, `requireAdmin`, seed script. | 401/403 paths; hash never serialised; expired token rejected | 60 m |
| **3** | Events: create, list, search, detail, update, delete. | Every E3–E7/E12 guard red→green; `/search` route-order proof; dup code on create **and** update | 75 m |
| **4** | Booking engine: book, add-seats, my bookings, cancel. | R1–R12 each named; "seats unchanged" asserted; 2 concurrency tests | 90 m |
| **5** | Client foundation: Router, tokens, `AuthContext`, guards, API client, design tokens, shell. | Login → events → logout works end to end | 75 m |
| **6** | Client features: register/login, event list + filters, book dialog, My Bookings, admin CRUD + add-seats. | F1–F17 demonstrable | 120 m |
| **7** | README (setup, API, screenshots, test report, **My AI Usage**), `prompts/` export, trailer verification, optional deploy. | Deliverable checklist complete | 60 m |

**Cut line if time runs out** — drop in this order: E12 detail endpoint → admin edit UI (keep API) → deployment → search UI extras (keep name + category). **Never drop:** R1–R12, auth, admin create/delete/add-seats, My Bookings + cancel, README, `prompts/`.

**Frontend route map:** `/login`, `/register` public; `/` events, `/bookings`, `/admin` guarded by role. Root redirects to `/login` when unauthenticated.

---

## 6. Ground rules (agreed)

1. **Layering is law:** routes → controllers → services → models. No repository layer.
2. **TDD is a commit protocol:** no `feat` without its preceding failing `test`.
3. **The brief is law:** no invented business rules; gaps are decided in §4 before coding.
4. **No read-modify-write on seats:** conditional atomic writes only.
5. **Validate at the edge:** every body, param and query through Zod.
6. **One error contract:** `{ message }` + the documented status code.
7. **Rule-coverage is the gate:** each of R1–R12 has a named test; no percentage target.
8. **Zero secrets in git:** `.env.example` only.
9. **Commit hygiene:** small, imperative, co-author trailer.
10. **Baseline UI hygiene:** native elements, labels, visible focus. No audits.
11. **No mystery dependencies:** anything beyond the locked stack is added to §4 first.
12. **Demo-ready:** seeded admin, realistic events, one-command run.

---

## 7. Status

Backend complete and green: 110 tests across auth, events, bookings (including admin event-wise roster and partial/concurrent cancellations) and transport headers, with typecheck and lint clean.

Frontend complete (phases 5–6 + UI polish): typed `fetch` client with token handling and 401 logout, `AuthProvider`, guarded routes, navbar, split-panel auth screens, ticket-stub event cards with category chips and filters, booking dialog (synced on refresh), My Bookings with partial/full cancel dialog, and the admin console (create, edit, delete, add seats, view event bookings). Gated by `npm run typecheck`, `npm run lint` (`oxlint`), and `npm run build`.

Phase 7 documentation updated: `docs/test-report/README.md` + `docs/test-report/jest-output.txt` populated from the 110-test Jest run, `seed:demo` script added and executed (5 demo users, 16 events across all categories, 10 bookings), and `README.md` updated with key design decisions, API table, test summary, and `My AI Usage` subheadings.

Still outstanding: capturing live UI screenshots into `docs/screenshots/` (blocked in this session
because Chrome remote debugging was not active), filling in `My AI Usage`, exporting raw sessions
into `prompts/`, and committing the working tree.
