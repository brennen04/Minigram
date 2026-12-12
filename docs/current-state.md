# Current Project State

**Reviewed:** 2026-12-12  
**Status:** Core authentication, posts, feed, likes, and comments are implemented. Profiles are in progress; following, quality work, deployment, and portfolio polish remain. This snapshot includes uncommitted working-tree changes.

## Milestone Progress

| Milestone | Status | Evidence and remaining work |
| --- | --- | --- |
| M1 Foundation | Implemented | AdonisJS, React, Inertia, TypeScript, SQLite, Tailwind, shadcn/ui, ESLint, and Prettier are configured. |
| M2 Authentication | Implemented; further manual verification useful | Signup, login, logout, session authentication, route protection, and username validation are present. Check signup and rendered errors in a browser. |
| M3 Posts | Implemented; verification remains | Authenticated image upload and own-post deletion are present, including server validation, ownership checks, related-record deletion, and file cleanup. Check invalid uploads and the complete flow in a browser. |
| M4 Feed | Implemented; browser verification remains | The authenticated global feed shows newest posts first, loads batches of 20 with a cursor, and has empty, loading, and retry states. Check scrolling past 20 posts in a browser. |
| M5 Social interaction | Implemented; further manual verification useful | Likes, unlikes, comment creation, and author-only comment deletion are present. The developer previously confirmed the comment flow; verify likes with two accounts. |
| M6 Profiles | In progress | Authenticated username-based profiles show name, bio, and posts. Feed and navigation link to profiles; owners can edit their name and bio. Avatar upload and removal actions exist in the uncommitted working tree, but the page does not display uploaded avatars or offer avatar controls. Profile posts currently load without pagination. |
| M7 Following | Not implemented | Follow records, actions, controls, and follower/following counts remain. |
| M8 Quality | In progress | Functional coverage exists, but responsive design, accessibility, error handling, and end-to-end browser verification need a deliberate pass. |
| M9 Deployment | Not completed | Database and upload paths are configurable; hosting, persistent storage, backups, and deployment verification remain open. |
| M10 Portfolio polish | Not completed | README, screenshots, demo account, deployed URL, and other portfolio materials remain. |

## Current Implementation Notes

- Image files live outside SQLite. Posts and avatars store paths; public uploads use UUID filenames. Database and file operations are not atomic, so failed cleanup or a crash can leave orphaned files.
- Profile text updates derive the owner from the session. Names are limited to 100 characters and bios to 64. The avatar actions accept JPEG, PNG, or WebP files up to 5 MB and check their signatures.
- Profile pages currently require authentication. The planned follower counts and following functionality are absent.
- The feed is global. Comments are loaded on demand; both comments and profile posts currently have no pagination.
- Some reference documents mix planned routes and behavior with implemented features. In particular, `docs/api-contract.md` lists planned post-detail, profile-settings, and follow routes, and `docs/architecture.md` says the feed and create-post form are still pending. Consult `start/routes.ts` and this snapshot for the current implementation.

## Verification on 2026-12-12

- Full functional suite: **39 passed** using Node 24.24.0. The test server reported that Vite WebSocket port 24678 was already in use, but the suite completed successfully. An image cleanup error was logged by a test exercising that failure path.
- Backend and frontend TypeScript checks: **passed** using Node 24.24.0.
- Full lint: **failed with 41 errors**, including formatting errors in `inertia/components/ui/button.tsx` and `tests/functional/comments_route.spec.ts`, and `@unicorn/no-await-expression-member` errors in functional tests.
- The default `node` command did not find a configured Node version satisfying the project's `>=24` requirement; the checks used the bundled Node runtime explicitly.
- These checks do not establish browser usability, accessibility, or deployment readiness. Prior manual confirmation covered login, session refresh, logout, comments, and post deletion; other browser cases should be rechecked as the application changes.

## Suggested Next Step

Continue M6 with a small, agreed profile-avatar step: review the existing uncommitted server changes and decide how to present and edit avatars before implementing the interface. Follow the learning-first discussion and approval process in `AGENTS.md`.
