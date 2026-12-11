# EventHub — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Node.js (Express, CommonJS)**, **PostgreSQL**, and **React.js (Vite + Tailwind CSS)** following strict **Test-Driven Development (Red–Green–Refactor)**, **SOLID principles**, and automated **CI with GitHub Actions**.

---

## Features

- **Authentication & Role-Based Access Control**
  - User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with `bcryptjs` password hashing and JWT Bearer authentication.
  - Protected endpoints distinguishing standard users (`user`) and administrators (`admin`).
- **Event Management**
  - List upcoming events (`GET /api/events`) and search/filter by name, venue, category, date range, and price range (`GET /api/events/search`).
  - Admin-only event creation (`POST /api/events`), update (`PUT /api/events/:id`), deletion (`DELETE /api/events/:id`), and seat replenishment (`POST /api/events/:id/add-seats`) with unique `eventCode` enforcement.
- **Transactional Ticket Bookings**
  - Atomic ticket booking (`POST /api/events/:id/book`) with PostgreSQL row-level locking (`SELECT ... FOR UPDATE`), whole-number ticket validation, past-event prevention, and price snapshots.
  - Personal bookings view (`GET /api/bookings/me`) and owner-only pre-event cancellation (`POST /api/bookings/:id/cancel`) that atomically restores seats.
- **Single-Page Frontend (React + Tailwind CSS)**
  - Responsive dashboard, search & multi-filter controls, booking modal with sold-out/started guards, "My Bookings" page, and Admin management UI.

---

## Tech Stack

- **Backend:** Node.js, Express (`require` / `module.exports`), PostgreSQL (`pg`), `bcryptjs`, `jsonwebtoken`, Jest, Supertest, ESLint
- **Frontend:** React.js (Vite), React Router, Tailwind CSS, Vitest, React Testing Library, ESLint
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) with a PostgreSQL 17 service container

---

## Local Setup Instructions

### Prerequisites
- Node.js `>= 20`
- PostgreSQL `>= 15` (running locally on port `5432`)

### 1. Database Setup
Create two PostgreSQL databases (one for development, one for tests):
```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env and set your PostgreSQL DATABASE_URL and JWT_SECRET
npm install
npm run db:migrate
npm run db:seed
npm run dev
```
The API runs on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The React SPA runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### 4. Running Tests & Linting
```bash
# Backend unit & integration tests + coverage
cd backend
npm test
npm run test:coverage
npm run lint

# Frontend tests, lint & production build
cd frontend
npm test
npm run lint
npm run build
```

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google Deepmind AI Coding Assistant)**

### How I Used AI
- **Planning & Architecture:** Used AI to review the TDD Kata specification, design the PostgreSQL relational schema (`users`, `events`, `bookings`), and structure the backend cleanly into `routes -> controllers -> services -> repositories` following SOLID principles.
- **Test-Driven Development (Red–Green–Refactor):** Used AI to draft failing unit and Supertest specifications first (`RED`), implement minimal passing code (`GREEN`), and refactor shared validators/helpers (`REFACTOR`) across small, atomic commits.
- **CI/CD & Documentation:** Used AI to configure `.github/workflows/ci.yml` (PostgreSQL 17 service container, linting, test coverage, and frontend build) and draft local setup documentation.
- **Co-Authorship & Raw Transcripts:** Every commit created with AI assistance honestly documents what the AI contributed and includes the `Co-authored-by: Antigravity <AI@users.noreply.github.com>` trailer. Unedited AI conversation transcripts are preserved in the `prompts/` directory.

### Reflection on Workflow Impact
- Working in strict Red–Green–Refactor increments with AI kept each change small, testable, and easy to verify line by line.
- Reviewing every generated function, SQL query, and React component ensured I understand the exact syntax, error handling, and transaction boundaries rather than treating AI output as a black box.
