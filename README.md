# TaskFlow

A full-stack collaborative workspace and Kanban task management platform with role-based access control, real-time synchronization, analytics, and bilingual Arabic/English support.

![Main project screenshot](docs/images/main-screen.png)

## Live Demo
- Demo: [https://taskflow.nexustec.xyz](https://taskflow.nexustec.xyz)
- Case study: Not published yet
- Status: MVP

## Features
- Workspace, project, task, and comment management with role-based permissions.
- Kanban boards with `TODO`, `IN_PROGRESS`, `IN_REVIEW`, and `DONE` stages.
- Cross-workspace task views, filtering, assignees, priorities, and due dates.
- JWT authentication using `httpOnly` cookies, automatic refresh, and Redis token blacklisting.
- Workspace roles for administrators, project managers, and members.
- Real-time task and comment updates through Socket.io.
- Redis-cached workspace analytics and bilingual Arabic/English (`RTL`/`LTR`) interfaces.

## Screenshots

| Screen | Description |
|---|---|
| ![TaskFlow landing page](docs/images/main-screen.png) | Main landing page and product overview. |
| ![TaskFlow workspace dashboard](docs/images/dashboard.png) | Workspace dashboard with tasks and analytics. |
| ![TaskFlow Kanban board](docs/images/kanban.png) | Kanban board for managing project tasks. |
| ![TaskFlow team management](docs/images/team.png) | Workspace member and role management. |

## Tech Stack
- Frontend: Next.js 16, React 19, TypeScript, Tailwind CSS v4, Zustand, TanStack React Query, Axios, Next Intl, Socket.io Client.
- Backend: Node.js 22, Express 5, TypeScript, Prisma 7, Zod, JWT, bcryptjs, Socket.io.
- Database: PostgreSQL 16 with Prisma; Redis 7 for caching, rate limiting, and token blacklisting.
- Testing: Vitest and Supertest on the backend; Vitest on the frontend.
- Deployment: Docker, Docker Compose, GitHub Actions, Vercel-ready frontend, and VPS-compatible backend.

## Architecture

The Next.js frontend communicates with the Express API through REST and Socket.io. The backend is a modular monolith organized around authentication, workspaces, projects, tasks, comments, and analytics. PostgreSQL stores application data, while Redis provides caching, rate limiting, and session-security features.

```mermaid
flowchart LR
    Browser[Next.js Frontend] -->|REST| API[Express API]
    Browser <-->|WebSocket| Socket[Socket.io]
    API --> PostgreSQL[(PostgreSQL)]
    API --> Redis[(Redis)]
    API --> Socket
```

## Getting Started

### Requirements
- Node.js 22 or newer.
- npm.
- PostgreSQL 16.
- Redis 7.
- Docker and Docker Compose are recommended for local infrastructure.

### Installation

#### Docker Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/hocineBouhalab/TaskFlow.git
   cd TaskFlow
   ```
2. Create the backend environment file:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Set strong values for `POSTGRES_PASSWORD`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.
4. Start PostgreSQL, Redis, and the backend:
   ```bash
   cd backend
   docker compose up -d --build
   docker compose exec backend npx prisma migrate deploy
   ```
5. Seed demo data if needed:
   ```bash
   npm run seed
   ```
6. Start the frontend:
   ```bash
   cd ../frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
7. Open `http://localhost:3000`.

#### Manual Setup
1. Clone the repository and install backend dependencies:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   npx prisma generate
   npx prisma migrate deploy
   npm run dev
   ```
2. In another terminal, install and start the frontend:
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
3. Run PostgreSQL and Redis locally or update `DATABASE_URL` and `REDIS_URL` to use remote instances.
4. Open `http://localhost:3000`.

### Environment Variables

#### Backend
| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend listening port | `5002` |
| `NODE_ENV` | Runtime environment | `development` |
| `CLIENT_URL` | Comma-separated allowed frontend origins | `http://localhost:3000` |
| `POSTGRES_USER` | PostgreSQL username | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `replace-with-a-strong-password` |
| `POSTGRES_DB` | PostgreSQL database name | `taskflow_db` |
| `POSTGRES_HOST_PORT` | Optional published PostgreSQL port | `5432` |
| `DATABASE_URL` | Prisma database connection string | `postgresql://postgres:password@localhost:5432/taskflow_db?schema=public` |
| `REDIS_HOST` | Redis host | `127.0.0.1` |
| `REDIS_PORT` | Redis container port or local port | `6379` |
| `REDIS_URL` | Redis connection string | `redis://localhost:5379` |
| `REDIS_HOST_PORT` | Optional published Redis port | `5379` |
| `JWT_ACCESS_SECRET` | Access-token signing secret | `replace-with-a-random-value-of-32-or-more-characters` |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret | `replace-with-a-different-random-value` |
| `COOKIE_SECURE` | Use secure cookies in HTTPS deployments | `false` |
| `COOKIE_SAME_SITE` | Cookie SameSite policy | `lax` |
| `COOKIE_DOMAIN` | Optional shared cookie domain | `.example.com` |

#### Frontend
| Variable | Description | Example |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Express API base URL | `http://localhost:5002/api/v1` |
| `NEXT_PUBLIC_SOCKET_URL` | Socket.io server URL | `http://localhost:5002` |

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── modules/           # Authentication, workspaces, projects, tasks, comments, analytics
│   │   ├── middlewares/       # Auth, validation, rate limiting, health, logging, errors
│   │   ├── lib/               # PostgreSQL, Redis, JWT, logger, and Socket.io infrastructure
│   │   ├── routes/            # API route composition
│   │   └── server.ts          # Backend entry point
│   ├── prisma/
│   │   ├── schema.prisma      # Data model
│   │   ├── migrations/        # Database migrations
│   │   └── seed.ts            # Demo data
│   └── tests/                 # Vitest and Supertest integration suites
├── frontend/
│   └── src/
│       ├── app/               # Next.js App Router pages
│       ├── components/        # Shared and dashboard components
│       ├── lib/               # API and Socket.io clients
│       ├── services/          # Frontend API services
│       ├── stores/            # Zustand state
│       └── i18n/              # Internationalization configuration
├── docs/                      # Screenshots and portfolio assets
└── .github/workflows/         # GitHub Actions CI pipeline
```

## Available Scripts

### Backend
| Command | Description |
|---|---|
| `npm run dev` | Start the backend with automatic restarts. |
| `npm run build` | Generate Prisma Client and compile TypeScript. |
| `npm test` | Run the Vitest unit and integration test suite. |
| `npm run seed` | Load demo workspaces, users, projects, tasks, and comments. |
| `npx prisma migrate deploy` | Apply committed database migrations. |
| `npx prisma generate` | Generate the Prisma Client. |

### Frontend
| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Create an optimized production build. |
| `npm start` | Start the production Next.js server. |
| `npm run lint` | Run ESLint checks. |
| `npm test` | Run frontend Vitest tests. |

## Testing

The backend integration suite covers authentication, health checks, workspaces, projects, tasks, comments, analytics, and authorization policies. Frontend tests cover core client-side behavior and shared UI logic.

Start PostgreSQL and Redis, apply migrations, and run the backend suite:

```bash
cd backend
npx prisma migrate deploy
npm test
```

Run the frontend checks from the frontend directory:

```bash
cd frontend
npx tsc --noEmit
npm run lint
npm test
npm run build
```

GitHub Actions runs backend type-checking, migrations, tests, and Docker build verification, plus frontend type-checking, linting, tests, and production build validation.

## Known Limitations
- Email invitations and attachment uploads are not implemented; workspace members must already have TaskFlow accounts.
- No audit log or notification center is currently provided for workspace activity.
- Refresh-token and logout behavior relies on Redis state and should be included in disaster-recovery planning.
- Demo seed accounts are for local and demo environments only and are blocked in production.
- No dedicated drag-and-drop library is used; Kanban status changes use UI controls and API updates.
- Final production screenshots and a public live-demo URL still need to be added.

## Roadmap
- Add email invitations and notification delivery.
- Add task attachments and activity history.
- Expand automated end-to-end coverage across authentication and Kanban workflows.
- Add support for invite links and external team members.
- Improve workspace and project search, filtering, and bulk actions.
- Add production monitoring, structured alerting, and deployment documentation.

## Author
- Name: Hocine Bouhalab
- GitHub: [https://github.com/hocineBouhalab](https://github.com/hocineBouhalab)
- Repository: [https://github.com/hocineBouhalab/TaskFlow](https://github.com/hocineBouhalab/TaskFlow)
