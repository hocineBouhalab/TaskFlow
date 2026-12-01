# TaskFlow

A full-stack collaborative workspace, project, and Kanban task management platform with real-time WebSocket synchronization, role-based access control (RBAC), workspace analytics, and bilingual Arabic/English (`RTL`/`LTR`) support.

---

## Tech Stack

### Backend (`/backend`)
- **Runtime & Framework**: Node.js 20, Express 5, TypeScript
- **Database & ORM**: PostgreSQL 16 with Prisma ORM (`@prisma/client` + `@prisma/adapter-pg`)
- **Caching, Sessions & Queues**: Redis 7 (`ioredis`), BullMQ background worker, Redis-backed rate limiting (`express-rate-limit` + `rate-limit-redis`)
- **Real-time**: Socket.io (workspace rooms for instant task and comment updates)
- **Security & Validation**: JWT (`accessToken` + `refreshToken` in `httpOnly` cookies), Redis token blacklisting on logout, `bcryptjs`, `helmet`, `cors`, Zod validation
- **Testing**: Vitest + Supertest (`npm test`)

### Frontend (`/frontend`)
- **Framework**: Next.js 16.4 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4
- **State & Data**: Zustand, TanStack React Query, Axios (with automatic refresh-token interceptor)
- **Internationalization**: `next-intl` (Arabic `ar` RTL and English `en` LTR)
- **Real-time Client**: `socket.io-client`

---

## Project Structure

```text
TaskFlow-PR/
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI (backend tests, builds, lint, Docker)
├── backend/
│   ├── prisma/                 # Prisma schema & migrations
│   ├── src/
│   │   ├── controllers/        # Auth, Workspace, Project, Task, Comment, Analytics
│   │   ├── lib/                # Prisma, Redis, BullMQ connection, Socket.io, Logger
│   │   ├── middlewares/        # Auth, validation, rate limiter, healthcheck
│   │   ├── queues/ & workers/  # BullMQ queue & worker
│   │   ├── routes/             # Express v1 API routers
│   │   ├── schemas/            # Zod request validation schemas
│   │   └── server.ts           # Express + Socket.io entry point
│   ├── tests/                  # Vitest unit & Supertest integration tests
│   ├── Dockerfile              # Multi-stage production Docker build
│   ├── docker-compose.yml      # PostgreSQL + Redis + Backend services
│   └── .env.example
└── frontend/
    ├── messages/               # ar.json & en.json translations
    ├── src/
    │   ├── app/[locale]/       # Landing, Login, Register, Dashboard, Kanban pages
    │   ├── components/         # Modals, Kanban columns, Task cards, Sidebar
    │   ├── lib/                # Axios client, Socket client, Zod schemas
    │   ├── services/           # API service modules
    │   └── stores/             # Zustand auth store
    └── .env.example
```

---

## Key Features & Roles

- **Authentication & Session Management**: Registration, login, token refresh rotation, and Redis-backed token revocation on logout.
- **Role-Based Access Control (RBAC)** per workspace:
  - `WORKSPACE_ADMIN`: Create workspaces, invite members, create/delete projects, manage tasks.
  - `PROJECT_MANAGER`: Create, edit, and move tasks; view team members and analytics.
  - `MEMBER`: View workspace projects/tasks, collaborate via real-time comments, and delete own comments.
- **Real-Time Kanban Board**: Task filtering by search query and priority, status transitions (`TODO`, `IN_PROGRESS`, `DONE`), and live updates across connected workspace members.
- **Workspace Analytics**: Completion rate, status/priority breakdowns, and overdue task count cached in Redis (`60s` TTL, invalidated on task mutations).
- **Health Check**: `GET /health` verifies PostgreSQL and Redis connectivity.

---

## Getting Started

### 1. Environment Variables

Copy the example files and configure secrets if needed:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Run Backend + Databases with Docker

From `/backend`:

```bash
cd backend
docker compose up -d --build
docker compose exec backend npx prisma migrate deploy
```

> Or run only Postgres & Redis in Docker (`docker compose up -d postgres redis`) and start the backend locally in watch mode (`npm run dev`).

### 3. Run Frontend

From `/frontend`:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Verification Commands

### Backend
```bash
cd backend
npx prisma generate
npx tsc --noEmit
npm run build
npm test
```

### Frontend
```bash
cd frontend
npx tsc --noEmit
npm run lint
npm test
npm run build
```
