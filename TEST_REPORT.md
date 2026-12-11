# Test Report — Event Ticket Booking System

## Summary

| Suite | Command | Result | Details |
| --- | --- | --- | --- |
| Backend Unit & HTTP Tests | `cd backend && npm run test:coverage` | **Passed** | `13` unit suites / `63` tests passed (`1` PostgreSQL integration suite / `3` tests skipped locally when `DATABASE_URL` is unset; runs automatically in GitHub Actions CI with PostgreSQL 17) |
| Backend Linter | `cd backend && npm run lint` | **Passed** | `0` errors, `0` warnings |
| Frontend Component & Page Tests | `cd frontend && npm test` | **Passed** | `6` test files / `15` tests passed |
| Frontend Linter | `cd frontend && npm run lint` | **Passed** | `0` errors, `0` warnings |
| Frontend Production Build | `cd frontend && npm run build` | **Passed** | Built `43` modules via Vite |

---

## Backend Unit Coverage Breakdown (`npm run test:coverage`)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| `src/app.js` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/controllers/authController.js` | 100.00 | 50.00 | 100.00 | 100.00 |
| `src/controllers/bookingController.js` | 94.11 | 50.00 | 100.00 | 94.11 |
| `src/controllers/eventController.js` | 83.33 | 50.00 | 100.00 | 83.33 |
| `src/middleware/authMiddleware.js` | 87.50 | 90.00 | 100.00 | 87.50 |
| `src/middleware/errorHandler.js` | 100.00 | 83.33 | 100.00 | 100.00 |
| `src/routes/` (`auth`, `events`, `bookings`) | 100.00 | 50.00 | 100.00 | 100.00 |
| `src/services/authService.js` | 97.05 | 84.00 | 100.00 | 97.05 |
| `src/services/bookingService.js` | 96.66 | 92.85 | 100.00 | 96.66 |
| `src/services/eventService.js` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/utils/` (`AppError`, `jwt`, `parseId`, `password`) | 93.10 | 58.33 | 100.00 | 93.10 |
| `src/validators/eventValidator.js` | 86.20 | 82.81 | 73.33 | 86.20 |

> **Note:** PostgreSQL repository queries (`src/repositories/`) and concurrent `Promise.all` booking/cancellation lock tests are exercised end-to-end against **PostgreSQL 17** in [postgres.integration.test.js](backend/tests/integration/postgres.integration.test.js) via GitHub Actions CI (`.github/workflows/ci.yml`), and locally whenever `DATABASE_URL` or `TEST_DATABASE_URL` is configured in `backend/.env`.

---

## Frontend Test Breakdown (`npm test`)

- `src/App.test.jsx` (`2` tests): logged-out render & role-based Admin nav link visibility
- `src/api/client.test.js` (`3` tests): query string builder, Bearer token header injection, backend error parsing
- `src/pages/AuthPages.test.jsx` (`3` tests): login submission, error alert display, registration submission
- `src/pages/EventsPage.test.jsx` (`3` tests): upcoming list, sold-out/started disabled buttons, search filters, booking modal seat decrement
- `src/pages/MyBookingsPage.test.jsx` (`2` tests): booking table rendering, cancel button eligibility, cancellation status update
- `src/pages/AdminPage.test.jsx` (`2` tests): event creation, seat replenishment, deletion
