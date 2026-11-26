# Current Project State

**Reviewed:** 2026-11-26

**Status:** AdonisJS/Inertia foundation and authentication customization are underway. Social features have not started.

## What Is Working

- One AdonisJS application is set up with React, Inertia, TypeScript, Vite, Lucid, SQLite, and session authentication.
- Registration, login, logout, guest-route protection, authenticated-route protection, and a shared authenticated-user prop are present.
- Registration validates email format and uniqueness, password length, and password confirmation.
- Registration collects a username; the server normalizes it to lowercase and validates its format and uniqueness for future profile URLs.
- A migration adds the required unique username, assigns existing accounts `user_<id>` placeholders, and regenerates the Lucid schema. The authenticated-user transformer exposes the username to React.
- On 2026-11-26, the migration ran locally; three focused username tests, backend and frontend TypeScript checks, and lint on changed files passed. Browser registration and route-level behavior still need verification.

## Main Issues To Resolve Before Building Features

### 1. Usernames are in place; profile fields come later

The `users` table includes a unique `username` for future public profiles such as `/users/:username`; later profile fields also include `bio` and `avatar_url`.

The agreed model is required `username`, optional `full_name`, unique `email`, and `password`. Username is now included in registration, validation, the shared user transformer, and the database. Existing accounts receive a unique `user_<id>` placeholder during migration. `bio` and `avatar_url` remain profile-milestone fields.

### 2. Documentation and implementation are temporarily out of sync

- The application contract now lives at `docs/api-contract.md`.
- The starter's `/signup` URL is the agreed registration route; it was kept because changing the URL offers no technical benefit.
- Inertia and AdonisJS server-owned routes are the agreed routing approach; React Router will not be added.
- Tailwind CSS and shadcn/ui are still not installed and will be configured in their own foundation step.

The written plan is now the source of truth. The next implementation steps will bring the template into line with it.

### 3. The visible UI is starter content

The home page, CSS, and general layout are largely the default Adonis/Inertia starter interface. This is expected during initialization, but they do not yet represent the MiniGram feed, profiles, or responsive social-app experience.

### 4. Authentication coverage is incomplete

Focused username validation tests are present. Further authentication route tests are needed:

- successful registration logs the user in;
- duplicate email or username is rejected;
- login and logout work;
- an unauthenticated request to an auth-only route redirects to login.

## Recommended Next Small Step

Add route-level registration coverage for successful signup and rejected invalid or duplicate usernames. Stop there before beginning posts.

## Verification Still Needed

- Run the full project lint and test suites as coverage grows.
- Manually verify signup, login, logout, and guest/auth redirects in the browser.
