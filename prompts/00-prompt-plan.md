## tests 

## Prompt 2: Ground rules
```
Write these rules into AGENTS.md and follow them for the whole project:

- TDD: for backend work write the failing tests first and stop. Implement only after I say so.
- SOLID and clean code: routes wire things up, controllers handle HTTP, services hold business rules,
  models hold data. Small functions, clear names, comments that explain why.
- Errors: one shape { "message": "..." } with 400, 401, 403, 404, 409.
- Don't commit anything. I'll review and commit myself.
- Don't add libraries or features I didn't ask for.
- I'll write some parts myself. When I say a file is mine, don't write or rewrite it.
- Explain each change in a few lines, because I have to defend it in an interview.

Decisions: PUT doesn't change seats (add-seats does), past events can't be booked or get seats,
an event with confirmed bookings can't be deleted, dates are stored in UTC.
```

## Prompt 3: Setup
```
Set up server/ and client/: package.json, tsconfig, scripts, Jest with ts-jest and Supertest,
Vite + React + Tailwind. Tests must use a real MongoDB database from MONGODB_URI_TEST, not an
in-memory one. Fill both .env.example files. Keep app.ts separate from server.ts so tests can import it.
No features yet.
```
Commit: `chore: set up server, client and test tooling`

## Prompt 4a: Auth tests
```
Auth, red step. Write tests in auth.test.ts only:
- POST /api/auth/register: success, duplicate email 409, missing or invalid fields 400,
  password never returned, a "role" sent in the body is ignored
- POST /api/auth/login: success returns a JWT, wrong password or unknown email 401
- auth middleware: no token or bad token 401; requireAdmin: normal user 403
Run them and show me they fail.
```
Commit: `test: add auth tests`

## Prompt 4b: Auth code
```
Now make the auth tests pass with the smallest clean implementation. Include seedAdmin.ts that reads
admin credentials from env. Run the tests and show the result.
```
Commit: `feat: add registration, login and role checks`

**Your turn:** write `server/src/validators/event.validator.ts` yourself (required fields, price >= 0,
whole seats >= 0, valid date). Tell OpenCode it is yours.
Commit: `feat: add event input validation` (no co-author if you wrote it without AI)

## Prompt 5a: Event tests
```
Events, red step, in event.test.ts:
- all event endpoints need a token; create, update, delete and add-seats need admin
- POST /api/events: fields are eventCode, name, venue, category (concert, conference, sports,
  theatre), dateTime, price, seatsAvailable
- duplicate eventCode rejected with a clear 409 on BOTH create and update
- GET /api/events returns only upcoming events, soonest first
- GET /api/events/search by name, venue, category, from/to date, minPrice/maxPrice, and combined
- PUT and DELETE, including 404
- POST /api/events/:id/add-seats with { "seats": 50 }: only whole numbers >= 1
event.validator.ts is mine, use it as it is. Run the tests and show them failing.
```
Commit: `test: add event and search tests`

## Prompt 5b: Event code
```
Make the event tests pass. Escape user input before using it in a search regex, and enforce the
unique eventCode with a database index too. If my validator has a bug, tell me instead of rewriting it.
The delete-with-bookings rule comes with bookings.
```
Commit: `feat: add event management and search`

## Prompt 6a: Booking tests
```
Bookings, red step, in booking.test.ts:
- POST /api/events/:id/book with { "tickets": 2 } reduces seats by 2
- reject 0, negative, decimal, text, and more than available; seats must stay unchanged
- past events can't be booked
- booking stores user, event, tickets, totalPrice (price at booking time x tickets), bookedAt,
  status; a later price change doesn't affect it
- two simultaneous requests for the last seat: only one succeeds
- GET /api/bookings/me returns only my bookings
- POST /api/bookings/:id/cancel: owner only, only before the event starts, seats come back,
  second cancel rejected
- deleting an event with confirmed bookings is rejected
Run and show them failing.
```
Commit: `test: add booking and cancellation tests`

## Prompt 6b: Booking code
```
Make the booking tests pass. Take seats with one atomic conditional update (seats >= tickets and
event in the future), and give them back if saving the booking fails. Cancel with an atomic
confirmed -> cancelled update so seats can't be returned twice. Explain why this avoids overselling.
```
Commit: `feat: add ticket booking and cancellation`

## Prompt 7: Frontend base
```
Frontend: API client that attaches the token, AuthContext, protected routes, navbar, login and
register pages with clear error messages. Responsive, Tailwind, consistent look.
```
Commit: `feat: add frontend auth screens`

## Prompt 8: Events and bookings UI
```
Events page with cards, search and filters, and a Book dialog to choose the ticket count and see the
total. Disable Book when sold out or already started. My Bookings page with Cancel only on bookings
that can still be cancelled. Add loading, empty and error states. Refresh seats after actions.
```
Commit: `feat: add event browsing and booking screens`

## Prompt 9: Admin UI
```
Admin page, visible only to admins: add, edit, delete (with confirmation) and add seats. Show the
server's error message, such as a duplicate event code. Check it works on a phone width.
```
Commit: `feat: add admin event management screens`

## Prompt 10: Review
```
Compare the project with every item in the checklist from the start and the attached PDF. List what
is missing or broken before fixing anything. Then run all tests with coverage.
```
Commit: `fix: ...` or `refactor: ...` describing what really changed

## Prompt 11: README
```
Write README.md: what the project is, setup and run steps for server and client, env variables,
admin seeding, API list, my decisions, screenshots from docs/screenshots, how to run tests, and the
real test report. Add a "My AI Usage" section with headings only for tools, how I used them and
reflection. I'll fill it in.
```
Commit: `docs: add README and test report`

---

## Committing
Run the app, read the diff, then commit (Git Bash, Mac or Linux):

```bash
git add .
git commit --cleanup=verbatim -F - <<'EOF'
feat: add ticket booking and cancellation

AI-assisted: OpenCode generated the implementation; I reviewed and tested it.


Co-authored-by: OpenCode <opencode@users.noreply.github.com>
EOF
```

Make the middle line true for each commit, for example:
- "OpenCode drafted the tests; I reviewed and adjusted them."
- "I wrote the validation; OpenCode helped debug one case."

## After the last session
Export each session (`opencode export <id> > prompts/01-name.json`), check for secrets, then commit
`docs: add AI chat history`. In "My AI Usage", mention that Claude helped plan and draft prompts.

## implementation tests prompts:

# Implementation prompts
Drafted with Claude's help. Send one at a time, in your own words, after the plan and AGENTS.md are updated.
For "red" prompts: run the tests, see them fail, commit, then send the "green" prompt.

## 1. Setup
```
Go ahead with setup only. server/: Express + TypeScript, Mongoose, Zod, Jest + ts-jest + Supertest.
client/: Vite + React + TypeScript + Tailwind + React Router. Tests use the real database in
MONGODB_URI_TEST, run serially and clean up between tests. Keep app.ts and server.ts separate.
Fill both .env.example files. No features yet. Tell me the commands to run.
```
Commit: `chore: set up server, client and test tooling`

## 2a. Auth tests (red)
```
Write only the auth tests. Register: 201 with user and token, role always "user" even if the body
sends one, no password hash in the response, 409 duplicate email, 400 invalid input.
Login: 200 with token, 401 for wrong password or unknown email. Middleware: 401 for missing, bad or
expired token, 403 for a normal user on an admin route. No implementation yet. Run them.
```
Commit: `test: add auth tests`

## 2b. Auth code (green)
```
Make the auth tests pass: User model, bcrypt, JWT (24h), requireAuth, requireAdmin, one error handler
returning { "message": "..." }, and seedAdmin.ts using env values. Run the tests.
```
Commit: `feat: add authentication and admin role`

## Your part: event validator
Write `server/src/validators/event.validator.ts` yourself with Zod: all fields required on create,
partial on update with no seatsAvailable, four fixed categories, price >= 0 (rupees), whole seats >= 0,
dateTime in the future.
Commit: `feat: add event validation`

## 3a. Event tests (red)
```
Write only the event tests. All event routes need login; writes and add-seats need admin.
Cover: create; 409 for duplicate eventCode on create and update; list shows only future events,
soonest first, including sold out; search by name, venue (partial, any case), category,
dateFrom/dateTo, priceMin/priceMax and combined; update (no seat change, no past date); delete; 404s;
add-seats accepts whole numbers >= 1 and is rejected for past events.
My event.validator.ts is finished, don't rewrite it. Run them.
```
Commit: `test: add event and search tests`

## 3b. Event code (green)
```
Make the event tests pass. Services use Mongoose directly. Unique index on eventCode, price stored as
integer paise, escape search text before using it in a regex. If my validator is wrong, explain it to
me first. Run all tests.
```
Commit: `feat: add event management and search`

## 4a. Booking tests (red)
```
Write only the booking tests. Book: seats decrease; reject 0, negative, decimal, text and more than
available with seats unchanged; reject past events; store user, event, tickets, unitPrice,
totalPrice, bookedAt, status; price changes don't alter old bookings; parallel requests for the last
seat give exactly one success. My bookings: only mine. Cancel: owner only, before the event's current
start time, seats returned once, second or parallel cancel rejected. Delete event: blocked if any
booking exists. Run them.
```
Commit: `test: add booking and cancellation tests`

## 4b. Booking code (green)
```
Make all tests pass. Use one conditional atomic update to take seats, and return them if saving the
booking fails. Cancel with a conditional confirmed -> cancelled update, then return seats. No
transactions, no read-then-save on seats. Explain how this stops overselling.
```
Commit: `feat: add booking and cancellation`

## 5. Frontend: auth
```
Build the API client (attaches token, shows server messages, logs out on 401), AuthContext using
localStorage, protected routes, navbar, login and register pages. Responsive Tailwind.
```
Commit: `feat: add login and registration screens`

## 6. Frontend: events and bookings
```
Events page: cards, search and filters, Book dialog with ticket count and total in INR. Disable Book
if sold out or started. My Bookings page: Cancel only where still allowed, with confirmation.
Loading, empty and error states. Refresh data after each action.
```
Commit: `feat: add event browsing and booking screens`

## 7. Frontend: admin
```
Admin page for admins only: add, edit, delete with confirmation, add seats. Show server errors such
as duplicate code or "event has bookings". Check the layout at phone width.
```
Commit: `feat: add admin screens`

## 8. Final check
```
Check the project against the PDF, item by item. List gaps first, then fix only those. Run all tests
with coverage and save the real output to docs/test-report/.
```
Commit: describe what actually changed.

## 9. README
```
Write README.md: overview, setup and run for both apps, env variables, admin seeding, API list,
decisions, how to test, real test results, screenshot links, and a "My AI Usage" section with empty
subheadings for tools, how I used them, and reflection.
```
Commit: `docs: add README and test report`

## Commit format
Use `git commit --cleanup=verbatim`. State truthfully what you and the AI each did:

```
<subject from above>

<e.g. OpenCode generated this; I reviewed and tested it.>


Co-authored-by: OpenCode <AI@users.noreply.github.com>
```
Leave off the trailer only if no AI helped with that commit.

## At the end
Export every session into prompts/, include this Claude chat, remove secrets, commit
`docs: add AI chat history`.
