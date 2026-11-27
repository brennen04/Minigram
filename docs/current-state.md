# Current Project State

**Reviewed:** 2026-11-27

**Status:** Foundation and core authentication are in place. Post creation and feed data have backend foundations; their browser interfaces and social actions remain.

## What Is Working

- One AdonisJS application is set up with React, Inertia, TypeScript, Vite, Lucid, SQLite, and session authentication.
- Registration, login, logout, guest-route protection, authenticated-route protection, and a shared authenticated-user prop are present.
- Registration validates email format and uniqueness, password length, and password confirmation.
- Registration collects a username; the server normalizes it to lowercase and validates its format and uniqueness for future profile URLs.
- A migration adds the required unique username, assigns existing accounts `user_<id>` placeholders, and regenerates the Lucid schema. The authenticated-user transformer exposes the username to React.
- Tailwind CSS and its official Vite plugin generate utility CSS through `inertia/css/app.css`. A violet phrase on the starter home page provides a visible check. The production build and TypeScript checks passed; browser verification remains.
- shadcn/ui is initialized with Base UI, Nova, and a neutral theme. The CLI writes reusable components under `inertia/components/ui`; `@/` resolves to `inertia/` in TypeScript and Vite. The login form uses the generated Button to verify integration. The build, frontend typecheck, and 14 functional tests passed; the button still needs a browser check.
- On 2026-11-26, the migration ran locally; username and signup-route tests, TypeScript checks, and lint on changed files passed. Browser signup still needs manual verification.
- M3 posts data foundation: a Lucid migration created `posts` with a required owner foreign key and image path, optional caption, and timestamps. `Post.author` and `User.posts` map the relationship. The migration ran locally; 16 functional tests passed, including author loading and rejection of an invalid owner. This prepares persistence for a later upload flow without storing images in SQLite.
- Early M5 likes data foundation: a migration created a user/post join table with foreign keys and a unique pair. This prevents duplicate or orphan likes at the database level while leaving counts derivable from rows. The migration ran locally; 17 functional tests passed, including the new constraint check. Like/unlike actions, authorization, UI, and comments remain.
- M3 post validator defines one JPEG, PNG, or WebP image up to 5 MB and an optional caption up to 128 characters. Validator tests passed; the upload route and browser form are still to be built.
- SQLite accepts an optional `DB_SQLITE_PATH` for a future persistent volume; absent that setting, development uses `tmp/db.sqlite3` and tests use memory. Deployment remains to be verified.
- Public image serving uses `UPLOADS_PATH` or `tmp/uploads` and accepts UUID v4 image filenames. Authenticated `POST /posts` validates and stores an image and post; the browser form, feed, and deployment remain unverified. Signature validation errors need Inertia form integration.
- Feed data uses Lucid to preload authors and return public post fields in pages of 20, newest first with ID as a tie-breaker. Tests cover an empty feed, multiple users, ordering, and pagination. The route and shadcn/ui page are not built yet.

## Authentication Testing

- Japa runs the existing validator tests and HTTP signup tests. Node's built-in `fetch` sends requests, including the CSRF cookie and token, to the AdonisJS test server without adding a client dependency.
- The tests apply Lucid migrations to an in-memory SQLite database and wrap each case in a rolled-back transaction. This tests the real schema without changing development accounts. The test server uses a temporary port to avoid conflicting with the development server.
- Fourteen functional tests passed, covering signup, login, logout, username and email rejection, session persistence across requests, and a guest's protected-route redirect. The tests reuse the session cookie to simulate a refresh and send a valid CSRF token when checking protected actions, so the auth middleware is reached.
- Signup validation and invalid-login tests also follow the HTML redirect and inspect the Inertia page data for an error. Browser rendering of those messages remains a manual check.
- The logout test uses updated cookies after `POST /logout`. Tests use the in-memory session store; they do not establish whether an old copied cookie can be replayed with the development cookie store.
- Manual login, authenticated refresh, and logout including refresh were confirmed by the developer on 2026-11-26.

## Main Issues To Resolve Before Building Features

### 1. Usernames are in place; profile fields come later

The `users` table includes a unique `username` for future public profiles such as `/users/:username`; later profile fields also include `bio` and `avatar_url`.

The agreed model is required `username`, optional `full_name`, unique `email`, and `password`. Username is now included in registration, validation, the shared user transformer, and the database. Existing accounts receive a unique `user_<id>` placeholder during migration. `bio` and `avatar_url` remain profile-milestone fields.

### 2. Documentation and implementation are temporarily out of sync

- The application contract now lives at `docs/api-contract.md`.
- The starter's `/signup` URL is the agreed registration route; it was kept because changing the URL offers no technical benefit.
- Inertia and AdonisJS server-owned routes are the agreed routing approach; React Router will not be added.
- Tailwind CSS and shadcn/ui are configured; visual checks of the starter pages remain.

The written plan is now the source of truth. The next implementation steps will bring the template into line with it.

### 3. The visible UI is starter content

The home page now introduces MiniGram, marks photo sharing and the feed as upcoming, and links guests to signup and login through named Inertia routes. The shared header displays the MiniGram name. The introduction uses responsive CSS and the shared authenticated-user prop to hide guest links after login; the frontend typecheck passed, while browser verification is pending. The feed and profiles are not implemented.

### 4. Authentication coverage is incomplete

Core signup, login, logout, session persistence, and guest access checks are covered. Manual checks of signup and rendered validation messages remain.

## Recommended Next Small Step

The [setup guide](adonis-react-setup-guide.md) records the reusable foundation workflow, installer choices, and known setup issues.

Continue M4: plan the shadcn/ui feed and connect the feed query to an Inertia route, then build the post form and error handling. M9 evaluates free Railway deployment and persistence; see [product scope](product-scope.md).

## Verification Still Needed

- Run the full project lint and test suites as coverage grows.
- Manually verify signup and its validation messages, including duplicate email, in the browser.
