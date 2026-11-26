# Current Project State

**Reviewed:** 2026-09-19  
**Status:** AdonisJS/Inertia application initialization. MiniGram feature development has not started yet.

## What Is Working

- One AdonisJS application is set up with React, Inertia, TypeScript, Vite, Lucid, SQLite, and session authentication.
- Registration, login, logout, guest-route protection, authenticated-route protection, and a shared authenticated-user prop are present.
- Registration validates email format and uniqueness, password length, and password confirmation.
- `npm run typecheck` completed successfully in the developer's local terminal on 2026-09-19.

## Main Issues To Resolve Before Building Features

### 1. User model update is planned, not yet implemented

The current `users` table contains `full_name`, `email`, and `password`. The product and route plan require a unique `username` for public profiles such as `/users/:username`; later profile fields also include `bio` and `avatar_url`.

The agreed model is required `username`, optional `full_name`, unique `email`, and `password`. `bio` and `avatar_url` remain profile-milestone fields. The next authentication implementation step will add `username` with a migration and update registration validation and the shared user transformer.

### 2. Documentation and implementation are temporarily out of sync

- The application contract now lives at `docs/api-contract.md`.
- `/register` is the agreed registration URL, but the starter implementation still uses `/signup` until the next authentication step.
- Inertia and AdonisJS server-owned routes are the agreed routing approach; React Router will not be added.
- Tailwind CSS and shadcn/ui are still not installed and will be configured in their own foundation step.

The written plan is now the source of truth. The next implementation steps will bring the template into line with it.

### 3. The visible UI is starter content

The home page, CSS, and general layout are largely the default Adonis/Inertia starter interface. This is expected during initialization, but they do not yet represent the MiniGram feed, profiles, or responsive social-app experience.

### 4. Tests have not been added

Japa's test configuration is installed, but there are no feature or route test files yet. Start with authentication tests once the user-model decision is made:

- successful registration logs the user in;
- duplicate email or username is rejected;
- login and logout work;
- an unauthenticated request to an auth-only route redirects to login.

## Recommended Next Small Step

Implement the agreed authentication model: add username support, change the registration route to `/register`, and add registration coverage. Stop there before beginning posts.

## Verification Still Needed

- Run `npm run lint` locally.
- Run `npm test` locally after tests are added.
- Manually verify signup, login, logout, and guest/auth redirects in the browser.
