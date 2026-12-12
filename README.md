# EventHub — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Node.js (Express, CommonJS)**, **PostgreSQL**, and **React.js (Vite + Tailwind CSS)** following strict **Test-Driven Development (Red–Green–Refactor)**, **SOLID principles**, and automated **CI with GitHub Actions**.

---

## Features & Architecture

- **Clean Layered Backend (`routes -> controllers -> services -> repositories`)**
  - Uses Node.js CommonJS (`require` / `module.exports`) and Dependency Injection (`createApp(deps)`), separating domain business logic from PostgreSQL persistence.
- **Authentication & Role-Based Access Control**
  - `POST /api/auth/register` & `POST /api/auth/login` with `bcryptjs` password hashing and JWT Bearer tokens.
  - Middleware guards: `authenticate` (JWT required) and `authorizeAdmin` (`role === 'admin'`).
- **Event Management & Search**
  - Upcoming events listing (`GET /api/events`) and multi-filter search (`GET /api/events/search` by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`).
  - Admin-only event CRUD (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`) and seat additions (`POST /api/events/:id/add-seats`) enforcing unique `eventCode`.
- **Race-Condition-Safe Ticket Booking & Cancellation**
  - Bookings (`POST /api/events/:id/book`) and cancellations (`POST /api/bookings/:id/cancel`) execute inside PostgreSQL `BEGIN ... COMMIT` transactions using **pessimistic row-level locking (`SELECT ... FOR UPDATE`)** plus `CHECK (seats_available >= 0)` database constraints.
  - Prevents overselling under concurrent requests (even when the same user double-clicks or multiple users book simultaneously) and prevents double-cancellations.
- **Minimal Desktop React SPA**
  - Clean neutral Tailwind CSS interface: Sign In / Register, Upcoming Events table with search/filter bar, Booking Modal with disabled states for sold-out or started events, My Bookings page with eligible Cancel actions, and Admin Management dashboard.

---

## API Endpoints Reference

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API health status |
| `POST` | `/api/auth/register` | Public | Register a new standard user |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/events` | User / Admin | List all upcoming events |
| `GET` | `/api/events/search` | User / Admin | Filter events by name, venue, category, date, price |
| `POST` | `/api/events` | Admin only | Create a new event (unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin only | Update event details |
| `DELETE` | `/api/events/:id` | Admin only | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin only | Add seats (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | User / Admin | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | User / Admin | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner only | Cancel confirmed booking before event starts |

---

## Local Setup Instructions

### Prerequisites
- Node.js `>= 20`
- PostgreSQL `>= 15` (running locally on port `5432`)

### 1. Database Setup
Create two PostgreSQL databases (one for development, one for integration tests):
```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your local PostgreSQL DATABASE_URL / TEST_DATABASE_URL and JWT_SECRET
npm install
npm run db:migrate
npm run db:seed
npm run dev
```
- API base URL: `http://localhost:5000`
- Default seeded admin credentials (configured in `.env.example`): `admin@eventhub.local` / `Admin@123`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
- React SPA URL: `http://localhost:5173` (Vite proxies `/api` to `http://localhost:5000`)

---

## Test Report & CI

See [TEST_REPORT.md](TEST_REPORT.md) for the full test and coverage summary (`66` backend unit/HTTP tests + `3` PostgreSQL concurrency integration tests + `16` frontend tests, all passing ESLint and production build checks).

CI runs automatically on every push and pull request to `main` via [.github/workflows/ci.yml](.github/workflows/ci.yml) using a `postgres:17` service container.

### Deployment (Vercel + Render + Cloud PostgreSQL)
- **Database:** Render PostgreSQL / Neon (`pool.js` automatically enables SSL for external domain hosts and supports Render internal non-SSL hostnames).
- **Backend (Render):** Root directory `backend`, Build `npm install`, Start `npm run db:migrate && npm run db:seed && npm start`, with `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, and admin seed env vars.
- **Frontend (Vercel):** Root directory `frontend`, Framework `Vite`, SPA rewrite configured in `frontend/vercel.json`, and Config env var `VITE_API_BASE_URL` pointing to the deployed Render API (`/api`).

### Application Views (Desktop UI)
1. **Sign In & Register:** Clean centered forms with validation and error alerts.
2. **Upcoming Events Dashboard:** Search/filter panel (`name`, `venue`, `category`, `date range`, `price range`), availability badges (`N left`, `Sold Out`, `Started`), and `Book` modal with live price preview.
3. **My Bookings:** Reservation history showing event details, ticket count, price snapshot, status (`confirmed` / `cancelled`), and `Cancel` action for eligible upcoming bookings.
4. **Admin Panel:** Event creation/update form, inline `Add Seats` controls, and delete actions.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google Deepmind AI Coding Assistant)**

### How I Used AI
- **Architecture & Database Concurrency:** Used AI to review the TDD Kata specification, design the relational schema (`users`, `events`, `bookings`), and implement pessimistic row locking (`SELECT ... FOR UPDATE`) inside PostgreSQL transactions to prevent double-booking and double-cancellation race conditions.
- **Strict TDD (Red–Green–Refactor):** Used AI step-by-step to write failing unit, Supertest HTTP, and React Testing Library tests first (`RED`), implement minimal passing code (`GREEN`), and extract shared validators/utilities (`REFACTOR`) across atomic commits.
- **Frontend & CI Pipeline:** Used AI to build the clean desktop React + Tailwind CSS pages (`LoginPage`, `RegisterPage`, `EventsPage`, `MyBookingsPage`, `AdminPage`) and configure `.github/workflows/ci.yml`.
- **Co-Authorship & Raw Transcripts:** Every AI-assisted commit includes an honest description of AI assistance and the `Co-authored-by: Antigravity <AI@users.noreply.github.com>` trailer. The unedited AI session transcript is preserved in [prompts/antigravity-session.jsonl](prompts/antigravity-session.jsonl).

### Reflection on Workflow Impact
- Building one small slice at a time in Red–Green–Refactor commits prevented large unverified dumps of code and made every module easy to inspect and explain line by line.
- Discussing design trade-offs (such as CommonJS `require` syntax, Dependency Injection for testability, and `SELECT ... FOR UPDATE` vs optimistic locking) strengthened my understanding of the underlying systems.
