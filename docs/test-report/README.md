# Test report

Paste the output of `cd server && npm test` here once the suite is green, plus a short table
mapping each business rule to the test that proves it.

## How to produce it

```bash
cd server && npm test 2>&1 | tee ../docs/test-report/jest-output.txt
```

## Rule coverage

| Rule | Behaviour                                  | Test |
| ---- | ------------------------------------------ | ---- |
| R1   | Event code unique (normalised)              | _pending_ |
| R2   | Duplicate rejected on create and on update  | _pending_ |
| R3   | Tickets are a whole number                  | _pending_ |
| R4   | Tickets >= 1                                | _pending_ |
| R5   | Tickets <= seats available                  | _pending_ |
| R6   | A rejected booking leaves seats unchanged   | _pending_ |
| R7   | Past events cannot be booked                | _pending_ |
| R8   | Full booking record persisted               | _pending_ |
| R9   | Only the owner can cancel                   | _pending_ |
| R10  | Cancel only before the event currently starts | _pending_ |
| R11  | Cancelling returns the seats                | _pending_ |
| R12  | No double cancel, no double refund          | _pending_ |

## Beyond R1–R12

| Behaviour                                | Test |
| ---------------------------------------- | ---- |
| 401 / 403 on every protected route       | _pending_ |
| Duplicate registration rejected          | _pending_ |
| `passwordHash` never serialised          | _pending_ |
| `/events/search` reachable (route order) | _pending_ |
| Parallel bookings never oversell         | _pending_ |
| Parallel cancels refund once             | _pending_ |
