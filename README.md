# MiniGram

**A full-stack photo-sharing application built to explore the fundamentals behind a social platform.**

![Status: In progress](https://img.shields.io/badge/status-in%20progress-8b5cf6)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-149eca?logo=react&logoColor=white)
![AdonisJS](https://img.shields.io/badge/AdonisJS-5a45ff?logo=adonisjs&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003b57?logo=sqlite&logoColor=white)

> **Work in progress:** MiniGram is a learning and portfolio project under active development. Core photo-sharing, profile, and following flows are implemented. Verification, quality improvements, and deployment remain.

## Overview

MiniGram is a lightweight Instagram-inspired application where users can share photos and interact with a community feed. The project focuses on practical full-stack development: authentication, image handling, relational data, authorization, validation, and testing.

## Features

- **Accounts:** Register with a username, log in, and maintain a session across page refreshes.
- **Photo posts:** Upload one image with an optional caption and delete your own posts.
- **Feed:** Browse a reverse-chronological feed with cursor-based pagination and infinite scrolling.
- **Interactions:** Like and unlike posts, add comments, and delete your own comments.
- **Profiles:** View a user's profile and posts, and edit your own name, bio, and avatar.
- **Following:** Follow and unfollow users and see follower and following counts on profiles.
- **Server-side safeguards:** Validate input and enforce ownership for protected actions.

### In progress and planned

- Verify profile editing and the full follow and unfollow flow with two accounts.
- Improve accessibility, responsive behavior, and end-to-end verification.
- Deploy the application with persistent storage and document backup and recovery.

See [project status](docs/current-state.md) and [product scope](docs/product-scope.md) for a more detailed view of progress and milestones.

## Technology

| Area              | Technologies                                           |
| ----------------- | ------------------------------------------------------ |
| Frontend          | React, TypeScript, Inertia.js, Tailwind CSS, shadcn/ui |
| Backend           | AdonisJS, TypeScript, Lucid ORM, VineJS validation     |
| Data and storage  | SQLite and local filesystem image storage              |
| Tooling and tests | Vite, Japa, ESLint, Prettier                           |

## Architecture

MiniGram is a single AdonisJS application with a React frontend connected through Inertia.js. AdonisJS owns routing, sessions, validation, authorization, and database access; React renders pages and manages interaction. SQLite stores application records, while image files are kept separately on disk.

The feed uses a timestamp-and-ID cursor to load posts in batches. Database constraints prevent duplicate likes, and the server checks ownership when users delete posts or comments. For implementation details and tradeoffs, see the [architecture](docs/architecture.md) and [architecture decisions](docs/architecture-decisions.md).

## Run locally

### Prerequisites

- Node.js **24 or newer** and npm
- Git

```bash
git clone https://github.com/brennen04/Minigram.git
cd Minigram
npm ci
```

Copy `.env.example` to `.env`:

```bash
# macOS / Linux
cp .env.example .env
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

Then generate an application key, run the migrations, and start the development server:

```bash
node ace generate:key
node ace migration:run
npm run dev
```

Open [http://localhost:3333](http://localhost:3333). The default local SQLite database and uploaded images are stored under `tmp/`. Optional `DB_SQLITE_PATH` and `UPLOADS_PATH` settings are documented in `.env.example`; they do not by themselves provide production persistence or backups.

## Checks

### Railway deployment preparation

For a Railpack service, set the build command to `npm run build` and the start command to `npm run start:railway` in Railway's service settings. The start command runs database migrations from the compiled build before starting the server. Railway mounts volumes at startup, so do not move these SQLite migrations to a pre-deploy command.

Mount a persistent volume at `/data` and set `DB_SQLITE_PATH=/data/minigram.sqlite3` and `UPLOADS_PATH=/data/uploads`. Configure `NODE_ENV=production`, `HOST=0.0.0.0`, `LOG_LEVEL=info`, `SESSION_DRIVER=cookie`, a newly generated secret `APP_KEY`, and `APP_URL` with the deployed HTTPS URL. Railway supplies `PORT`. Never commit the secret. Use one instance and verify backups, restart and redeployment persistence before relying on the deployment. These Railway settings have not yet been verified on a live deployment.

```bash
npm test functional # Run the functional suite
npm run lint       # Check lint rules
npm run typecheck  # Check backend and frontend TypeScript
npm run build      # Create a production build
```

Run the browser suite with Playwright's Chromium:

```bash
npx playwright install chromium --only-shell
npm test browser
```

To use a local Chrome or Chromium installation, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to the absolute path of the browser executable before running the browser suite.

## Documentation

- [Current project status](docs/current-state.md)
- [Product scope and milestones](docs/product-scope.md)
- [Architecture](docs/architecture.md)
- [Application contract and rules](docs/api-contract.md)
- [Database schema](docs/database-schema.md)
- [Architecture decisions](docs/architecture-decisions.md)

## License

[MIT](LICENSE)
