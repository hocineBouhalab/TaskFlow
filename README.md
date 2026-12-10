# TaskFlow

A full-stack collaborative workspace, project, and Kanban task management platform built with real-time WebSocket synchronization, role-based access control (RBAC), workspace analytics, and bilingual Arabic/English (`RTL`/`LTR`) support.

---

## Architecture & Deployment Model

- **Frontend (`/frontend`)**: Next.js 16.4 (App Router) + React 19 + Tailwind CSS v4 — designed for standalone deployment on **Vercel**.
- **Backend (`/backend`)**: Express 5 + TypeScript + Prisma 7 + PostgreSQL 16 + Redis 7 + Socket.io — packaged as a multi-stage Docker Compose stack bound to `127.0.0.1` for reverse-proxied **VPS** hosting (Nginx/Caddy + SSL).
- **Backend structure**: A modular monolith organized as domain slices under `backend/src/modules` (authentication, tasks, workspaces, projects, comments, and analytics). Each module owns its routes, controllers, validation schemas, and services; shared middleware and infrastructure remain outside the modules. The app is deployed as one API with one shared database.

---

## Tech Stack

### Backend (`/backend`)
- **Runtime & Framework**: Node.js 22, Express 5, TypeScript
- **Database & ORM**: PostgreSQL 16 with Prisma ORM (`@prisma/client` + `@prisma/adapter-pg`)
- **Caching, Sessions & Rate Limiting**: Redis 7 (`ioredis` + AOF persistence), Redis-backed rate limiting (`express-rate-limit` + `rate-limit-redis`)
- **Real-time**: Socket.io (authenticated workspace rooms with membership verification)
- **Security & Validation**: JWT (`accessToken` + `refreshToken` in `httpOnly` cookies, configurable `COOKIE_SAME_SITE`/`COOKIE_SECURE`/`COOKIE_DOMAIN` for cross-origin Vercel <-> VPS), Redis token blacklisting on logout, `bcryptjs`, `helmet`, multi-origin `cors`, `trust proxy`, Zod validation, graceful shutdown
- **Testing**: Vitest + Supertest (`npm test`), with integration suites split by domain and focused unit tests.

### Frontend (`/frontend`)
- **Framework**: Next.js 16.4 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 (neutral dark surface tokens `#09090B` / `#111114`)
- **State & Data**: Zustand, Axios (with automatic refresh-token interceptor)
- **Internationalization**: `next-intl` (Arabic `ar` RTL and English `en` LTR)
- **Real-time Client**: `socket.io-client`
- **Testing**: Vitest (`npm test`)

---

## Dashboard & Core Features

- **Overview (`/dashboard`)**: Cross-workspace KPIs (workspaces, open/in-progress/completed tasks), active tasks snapshot, and workspace cards.
- **Projects (`/dashboard/projects`)**: Searchable and workspace-filterable project directory with direct board navigation and project creation.
- **My Tasks (`/dashboard/tasks`)**: Unified table of assigned/created tasks across workspaces with inline status updates, priority/status filters, and search.
- **Team & Access (`/dashboard/team`)**: Workspace member directory, adding users with existing TaskFlow accounts by email, role updates (`WORKSPACE_ADMIN`, `PROJECT_MANAGER`, `MEMBER`), and member removal.
- **Account Settings (`/dashboard/settings`)**: Profile display name updates, password change, and RTL/LTR language switching.
- **Kanban Board (`/dashboard/[workspaceId]/projects/[projectId]`)**: Four task stages (`TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`), priorities including `URGENT`, drag-and-drop & quick status transitions, assignee status updates, real-time task & comment synchronization via Socket.io, and Redis-cached workspace analytics (`60s` TTL with automatic invalidation).
- **Health Check**: `GET /health` verifies PostgreSQL and Redis connectivity.

---

## Getting Started

### 1. Environment Variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

- For **local development outside Docker**: use the ports of your local services, commonly `PORT=5000`, `DATABASE_URL=postgresql://...@localhost:5432/...`, `REDIS_URL=redis://localhost:6379`, `COOKIE_SECURE=false`, and `COOKIE_SAME_SITE=lax`.
- For **VPS Docker behind Nginx + Vercel on custom domains**: configure `PORT=5002`, `POSTGRES_HOST_PORT` and `REDIS_HOST_PORT` to free host ports (the examples use `5432` and `5379`), and set `CLIENT_URL` to comma-separated frontend origins, such as `https://app.example.com,http://localhost:3000` (origins only; no paths). Set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=lax`. Compose publishes PostgreSQL and Redis on those host ports, while containers communicate over Docker's private network using `postgres:5432` and `redis:6379`. If you run the backend directly on the host instead of in Compose, point `DATABASE_URL` and `REDIS_URL` to the published host ports. A shared registrable domain (for example `app.example.com` + `api.example.com`) avoids third-party-cookie blocking; using the default `*.vercel.app` domain may require `SameSite=None`, which browsers can still block. Set a strong `POSTGRES_PASSWORD` and two distinct, randomly generated JWT secrets of at least 32 characters; production startup rejects missing or placeholder JWT values.

### 2. Run Backend + Databases with Docker

```bash
cd backend
docker compose up -d --build
docker compose exec backend npx prisma migrate deploy
```

> Or start only Postgres & Redis (`docker compose up -d postgres redis`) and run `npm run dev` locally.

### 3. Seed Demo Data (Optional)

```bash
cd backend
npm run seed
```

Demo accounts created by `npm run seed` for local/demo environments only (the seed script refuses to run when `NODE_ENV=production`):
- **Admin**: `admin@taskflow.demo` / `Demo123456!`
- **Project Manager**: `manager@taskflow.demo` / `Demo123456!`
- **Member**: `member@taskflow.demo` / `Demo123456!`

### 4. Run Frontend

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
The backend integration tests require PostgreSQL and Redis to be running with the connection settings from `backend/.env`, and the database migrations applied. Start the Docker dependencies before running the full backend suite.

### Frontend
```bash
cd frontend
npx tsc --noEmit
npm run lint
npm test
npm run build
```
