# MiniGram

**A full-stack photo-sharing application built with AdonisJS, React, and Inertia.js.**

![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-149eca?logo=react&logoColor=white)
![AdonisJS](https://img.shields.io/badge/AdonisJS-5a45ff?logo=adonisjs&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003b57?logo=sqlite&logoColor=white)

MiniGram is an Instagram-inspired and a deployed portfolio project that brings together account management, image uploads, social interactions, and a responsive interface in a single application.

**[Try the live app](https://shorturl.at/qZIUX)**

## Overview

Users can share photos, discover posts in a global feed, and connect through profiles, likes, comments, and follows. The project demonstrates full-stack development from database design and server-side authorization to interactive React interfaces and deployment.

## Features

- **Accounts:** Register with a username, log in, and maintain a session across page refreshes.
- **Photo posts:** Upload one image with an optional caption and delete your own posts.
- **Feed:** Browse a reverse-chronological feed with cursor-based pagination and infinite scrolling.
- **Interactions:** Like and unlike posts, add comments, and delete your own comments.
- **Profiles:** View a user's profile and scroll through their posts, and edit your own name, bio, and avatar.
- **Following:** Follow and unfollow users, see counts, and browse paginated follower and following lists on profiles.
- **Server-side safeguards:** Validate input and enforce ownership for protected actions.

## Tech stack

| Area              | Technologies                                                    |
| ----------------- | --------------------------------------------------------------- |
| Frontend          | React, TypeScript, Inertia.js, Tailwind CSS, shadcn/ui          |
| Backend           | AdonisJS, TypeScript, Lucid ORM, VineJS, session authentication |
| Data and storage  | SQLite and filesystem image storage                             |
| Tooling and tests | Vite, Japa, Playwright, ESLint, Prettier                        |

## Architecture

MiniGram is a single AdonisJS application with a React frontend connected through Inertia.js. AdonisJS owns routing, sessions, validation, authorization, and database access; React renders pages and manages interaction. SQLite stores application records, while image files are kept separately on disk.

Key engineering choices include:

- **Server-owned routing:** AdonisJS handles page requests and actions, while Inertia delivers server data to React without a separate public REST API.
- **Cursor-based feeds:** Posts are loaded in batches using creation time and ID, including a profile-specific feed that can scroll in both directions.
- **Relational integrity and authorization:** Database constraints prevent duplicate likes and follows. The server checks ownership before deleting posts or comments and prevents self-following.
- **Image handling:** Uploads are validated and stored outside SQLite. The application attempts to clean up files after failed saves or deletions.
- **Automated coverage:** Japa functional tests and Playwright browser tests cover core flows and selected failure cases.

For implementation details and tradeoffs, see the [architecture](docs/architecture.md) and [architecture decisions](docs/architecture-decisions.md).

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

## Deployment

For a Railpack service, set the build command to `npm run build` and the start command to `npm run start:railway` in Railway's service settings. The start command runs database migrations from the compiled build before starting the server. Railway mounts volumes at startup, so do not move these SQLite migrations to a pre-deploy command.

For a Railway deployment using a persistent volume mounted at `/data`, set `DB_SQLITE_PATH=/data/minigram.sqlite3` and `UPLOADS_PATH=/data/uploads`. Configure `NODE_ENV=production`, `HOST=0.0.0.0`, `LOG_LEVEL=info`, `SESSION_DRIVER=cookie`, a newly generated secret `APP_KEY`, and `APP_URL` with the deployed HTTPS URL. Railway supplies `PORT`. Use one instance and verify backups and persistence across restarts and redeployments for your deployment.

## Checks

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
