# Current Project State

**Reviewed:** 2026-11-29

**Status:** Authentication, post creation, feed, likes, and comments are implemented. Post deletion, profiles, following, quality review, and deployment remain.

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
- Early M5 likes data foundation: a migration created a user/post join table with foreign keys and a unique pair. This prevents duplicate or orphan likes at the database level while leaving counts derivable from rows. The migration ran locally; 17 functional tests passed at that step.
- M5 likes: authenticated POST and DELETE routes use the session user, reject missing posts, and make repeated requests safe. The feed supplies counts and viewer-specific state; a heart button updates after the action succeeds. Tests cover guest access, retries, viewer-specific state, and protecting another user's like. The heart and count need browser verification with two accounts.
- M5 comments: the feed shows counts and opens a desktop dialog or mobile drawer. Users can submit comments up to 256 characters and delete their own; the server validates and authorizes each action. The list and count refresh after success. The developer confirmed the comment flow works manually on 2026-11-29.
- Feed interaction labels use the same text size and weight for likes and comments, so their counts appear consistent.
- The local `APP_URL` and example use an explicit URL because the literal `${HOST}` and `${PORT}` placeholders failed URL validation in the observed Node environment. Update the URL if the local host or port changes.
- M3 post validator defines one JPEG, PNG, or WebP image up to 5 MB and an optional caption up to 128 characters. The upload route and create-post dialog use it.
- SQLite accepts an optional `DB_SQLITE_PATH` for a future persistent volume; absent that setting, development uses `tmp/db.sqlite3` and tests use memory. Deployment remains to be verified.
- Public image serving uses `UPLOADS_PATH` or `tmp/uploads` and accepts UUID v4 image filenames. Authenticated `POST /posts` validates and stores an image and post, then redirects to the feed. The shadcn/ui create-post dialog previews images and submits via Inertia; browser verification remains pending.
- The create-post dialog constrains its width and height, wraps long captions, limits preview height, and scrolls when needed to keep controls reachable. Recheck long captions and large previews in the browser.
- Feed data uses Lucid to preload authors and return batches of 20, newest first with ID as a tie-breaker. The protected `GET /feed` route validates a timestamp-and-ID cursor and renders posts using shadcn/ui Card and Avatar components. Images load lazily; an IntersectionObserver requests later batches through Inertia and provides retry on failure. Browser verification is pending.
- The starter's global spacing reset now belongs to Tailwind's base layer, allowing utility classes to supply the feed's margins and padding. Recheck the feed and existing pages in the browser after this shared CSS change.
- Starter form styles are scoped to the authentication forms so they do not stretch or restyle shadcn/ui buttons and inputs in the feed dialog. Recheck the feed, login, and signup in the browser.

## Feed Cursor and Planned Experience

- A cursor is a bookmark containing the creation timestamp and ID of the last post returned. The next query asks for posts older than that bookmark; the ID breaks timestamp ties. The query fetches one extra post to determine whether another batch exists.
- The feed requires login and shows everyone's posts. Cards display an avatar fallback, username, photo, caption, likes, and comments. Infinite scrolling is implemented; verify loading more than 20 posts in the browser.
- Functional tests cover ordering, cursor continuation, guest redirect, two authenticated batches, and invalid cursors. The comment actions and feed route also passed focused tests; a current full-suite result is not recorded here.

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

### 3. Feed functionality is in progress

The home page introduces MiniGram. The feed includes post creation, likes, and comments. Post deletion and profiles remain to be implemented; additional browser checks remain useful.

### 4. Authentication coverage is incomplete

Core signup, login, logout, session persistence, and guest access checks are covered. Manual checks of signup and rendered validation messages remain.

## Recommended Next Small Step

The [setup guide](adonis-react-setup-guide.md) records the reusable foundation workflow, installer choices, and known setup issues.

Plan own-post deletion, including authorization, related likes and comments, and image cleanup. Verify remaining browser cases such as invalid uploads and scrolling beyond 20 posts. M9 evaluates deployment and persistence; see [product scope](product-scope.md).

## Verification Still Needed

- Run the full project lint and test suites as coverage grows.
- Manually verify signup and its validation messages, including duplicate email, in the browser.
