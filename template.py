"""Creates the empty project structure. Run once from the repo root: python template.py
Existing files are never overwritten."""
from pathlib import Path

FILES = """
.gitignore
AGENTS.md
README.md
prompts/.gitkeep
docs/screenshots/.gitkeep
docs/test-report/.gitkeep

server/.env.example
server/src/app.ts
server/src/server.ts
server/src/config/env.ts
server/src/config/db.ts
server/src/models/User.ts
server/src/models/Event.ts
server/src/models/Booking.ts
server/src/routes/auth.routes.ts
server/src/routes/event.routes.ts
server/src/routes/booking.routes.ts
server/src/controllers/auth.controller.ts
server/src/controllers/event.controller.ts
server/src/controllers/booking.controller.ts
server/src/services/auth.service.ts
server/src/services/event.service.ts
server/src/services/booking.service.ts
server/src/middleware/auth.ts
server/src/middleware/requireAdmin.ts
server/src/middleware/errorHandler.ts
server/src/validators/auth.validator.ts
server/src/validators/event.validator.ts
server/src/validators/booking.validator.ts
server/src/utils/AppError.ts
server/src/scripts/seedAdmin.ts
server/tests/setup.ts
server/tests/auth.test.ts
server/tests/event.test.ts
server/tests/booking.test.ts

client/.env.example
client/src/api/client.ts
client/src/context/AuthContext.tsx
client/src/components/Navbar.tsx
client/src/components/ProtectedRoute.tsx
client/src/components/EventCard.tsx
client/src/components/SearchFilters.tsx
client/src/components/BookingDialog.tsx
client/src/components/EventForm.tsx
client/src/pages/LoginPage.tsx
client/src/pages/RegisterPage.tsx
client/src/pages/EventsPage.tsx
client/src/pages/MyBookingsPage.tsx
client/src/pages/AdminPage.tsx
"""

GITIGNORE = "node_modules/\n.env\ndist/\ncoverage/\n"

for line in FILES.split():
    path = Path(line)
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        path.write_text(GITIGNORE if path.name == ".gitignore" else "", encoding="utf-8")
        print("created", path)