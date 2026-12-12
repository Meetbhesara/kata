# Test Report — Event Ticket Booking System

## Summary

| Suite | Command | Result | Details |
| --- | --- | --- | --- |
| Backend Unit, HTTP & PostgreSQL Integration Tests | `cd backend && npm run test:coverage` | **Passed** | `14` suites / `69` tests passed (`13` unit/HTTP suites / `66` tests + `1` PostgreSQL concurrency & E2E integration suite / `3` tests) |
| Backend Linter | `cd backend && npm run lint` | **Passed** | `0` errors, `0` warnings |
| Frontend Component & Page Tests | `cd frontend && npm test` | **Passed** | `6` test files / `16` tests passed |
| Frontend Linter | `cd frontend && npm run lint` | **Passed** | `0` errors, `0` warnings |
| Frontend Production Build | `cd frontend && npm run build` | **Passed** | Built `43` modules via Vite |

---

## Backend Coverage Breakdown (`npm run test:coverage`)

**Overall:** `86.86%` Statements | `72.52%` Branches | `87.73%` Functions | `86.95%` Lines

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| `src/app.js` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/controllers/authController.js` | 100.00 | 50.00 | 100.00 | 100.00 |
| `src/controllers/bookingController.js` | 94.11 | 50.00 | 100.00 | 94.11 |
| `src/controllers/eventController.js` | 83.33 | 50.00 | 100.00 | 83.33 |
| `src/db/pool.js` | 100.00 | 80.00 | 100.00 | 100.00 |
| `src/middleware/authMiddleware.js` | 87.50 | 90.00 | 100.00 | 87.50 |
| `src/middleware/errorHandler.js` | 87.50 | 75.00 | 100.00 | 87.50 |
| `src/repositories/bookingRepository.js` | 97.72 | 83.33 | 100.00 | 100.00 |
| `src/repositories/userRepository.js` | 80.00 | 57.14 | 80.00 | 80.00 |
| `src/routes/` (`auth`, `events`, `bookings`) | 100.00 | 50.00 | 100.00 | 100.00 |
| `src/services/authService.js` | 97.05 | 84.00 | 100.00 | 97.05 |
| `src/services/bookingService.js` | 96.66 | 92.85 | 100.00 | 96.66 |
| `src/services/eventService.js` | 97.43 | 100.00 | 100.00 | 97.36 |
| `src/utils/` (`AppError`, `eventCode`, `jwt`, `parseId`, `password`) | 94.11 | 52.94 | 100.00 | 94.11 |
| `src/validators/eventValidator.js` | 87.09 | 83.82 | 75.00 | 86.88 |

---

## Frontend Test Breakdown (`npm test`)

- `src/App.test.jsx` (`2` tests): logged-out render & role-based Admin nav link visibility
- `src/api/client.test.js` (`3` tests): query string builder, Bearer token header injection, backend error parsing
- `src/pages/AuthPages.test.jsx` (`3` tests): login submission, error alert display, registration submission
- `src/pages/EventsPage.test.jsx` (`3` tests): upcoming list, sold-out/started disabled buttons, search filters, booking modal seat decrement
- `src/pages/MyBookingsPage.test.jsx` (`2` tests): booking table rendering, cancel button eligibility, cancellation status update
- `src/pages/AdminPage.test.jsx` (`3` tests): event creation, optional auto-generated event code, seat replenishment, deletion
