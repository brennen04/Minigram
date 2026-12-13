# Current Project State

**Reviewed:** 2026-12-13

**Status:** Core authentication, posts, feed, likes, comments, profiles, and following are implemented. Browser verification, quality work, deployment, and portfolio polish remain.

Railway preparation (2026-12-13): The production build succeeded locally, and its compiled `build/ace.js migration:run --force` applied seven migrations to a separate temporary SQLite database. The compiled server reported that it started, but a separate local HTTP request could not connect in this environment, so the production response and Railway deployment remain unverified. Railway's observed start command ran from the source root and could not find `bin/server.js`; the compiled server is under `build/bin/server.js`. Persistent volume, startup configuration, and backup verification remain.

The root `start:railway` script runs compiled migrations and starts the compiled server. Configure Railway's build command as `npm run build` and its start command as `npm run start:railway`; these settings and production dependencies still need verification on Railway.

The shared header uses the MiniGram logo beside the home link, and the browser tab references the same image as its icon. Verify both in the browser, including the icon's legibility at tab size.

## Milestone Progress

| Milestone | Status | Evidence and remaining work |
| --- | --- | --- |
| M1 Foundation | Implemented | AdonisJS, React, Inertia, TypeScript, SQLite, Tailwind, shadcn/ui, ESLint, and Prettier are configured. |
| M2 Authentication | Implemented; further manual verification useful | Signup, login, logout, session authentication, route protection, and username validation are present. Check signup and rendered errors in a browser. |
| M3 Posts | Implemented; verification remains | Authenticated image upload and own-post deletion are present, including server validation, ownership checks, related-record deletion, and file cleanup. Check invalid uploads and the complete flow in a browser. |
| M4 Feed | Implemented; browser verification remains | The authenticated global feed shows newest posts first, loads batches of 20 with a cursor, and has empty, loading, and retry states. Check scrolling past 20 posts in a browser. |
| M5 Social interaction | Implemented; further manual verification useful | Likes, unlikes, comment creation, and author-only comment deletion are present. The developer previously confirmed the comment flow; verify likes with two accounts. |
| M6 Profiles | Implemented; verification remains | Authenticated profiles show posts, bio and avatar. Owners can edit their name, bio and avatar in a dialog. Verify upload, removal and combined save; profile posts load without pagination. |
| M7 Following | Implemented; verification remains | The profile shows follower and following counts and provides follow/unfollow controls. Verify the complete two-account flow, including counts after refresh and mobile layout. |
| M8 Quality | In progress | Functional and browser tests cover selected failure and timing cases. Responsive design, accessibility, and broader browser verification still need a deliberate pass. |
| M9 Deployment | Not completed | Database and upload paths are configurable; hosting, persistent storage, backups, and deployment verification remain open. |
| M10 Portfolio polish | Not completed | README, screenshots, demo account, deployed URL, and other portfolio materials remain. |

## Current Implementation Notes

- Image files live outside SQLite. Posts and avatars store paths; public uploads use UUID filenames. Database and file operations are not atomic, so failed cleanup or a crash can leave orphaned files.
- Profile text updates derive the owner from the session. Names are limited to 100 characters and bios to 64. The avatar actions accept JPEG, PNG, or WebP files up to 5 MB and check their signatures.
- Profile pages require authentication. Follower and following counts are calculated from indexed follow relationships. The global feed includes posts from all users.
- The feed is global. Comments are loaded on demand; both comments and profile posts currently have no pagination.
- Profile photo and text updates use separate requests. A photo update can succeed even if the text update subsequently fails.
- Profile thumbnails open a profile-specific feed at the selected post, with newer and older posts loaded while scrolling. Likes, comments, and own-post deletion work on both feeds.
- The landing page presents a purple, lavender, and orange hero with a generated image, decorative heart and comment bubbles, and account or feed navigation.
- Login and sign-up use centered forms styled to match the landing page. Sign-up labels the optional full name and explains that the other fields are required. The header uses the same brand styling across pages.
- On narrow screens, the main content and header use smaller side spacing, and post controls can wrap. A browser check covers the authenticated header and post controls at 320, 340, and 390 CSS pixels.

## Verification on 2026-12-12

- Full functional suite: **39 passed** using Node 24.24.0. The test server reported that Vite WebSocket port 24678 was already in use, but the suite completed successfully. An image cleanup error was logged by a test exercising that failure path.
- Backend and frontend TypeScript checks: **passed** using Node 24.24.0.
- Full lint: **failed with 41 errors**, including formatting errors in `inertia/components/ui/button.tsx` and `tests/functional/comments_route.spec.ts`, and `@unicorn/no-await-expression-member` errors in functional tests.
- The default `node` command did not find a configured Node version satisfying the project's `>=24` requirement; the checks used the bundled Node runtime explicitly.
- These checks do not establish browser usability, accessibility, or deployment readiness. Prior manual confirmation covered login, session refresh, logout, comments, and post deletion; other browser cases should be rechecked as the application changes.

## Suggested Next Step

Follower and following counts open paginated lists with profile links on authenticated profile pages. Verify the dialog and navigation manually.

Complete the profile feed's post interactions by sharing the post card and removing its controls' assumptions about the global feed. Work in the following individually reviewed steps:

1. Extract the existing global-feed post card into a reusable component. Implemented on both feeds.
2. Adapt likes to work from either feed, including the server response and updating the visible count. Implemented and checked in browser tests.
3. Adapt comment loading, creation, and deletion for either feed. Implemented and checked with browser tests.
4. Adapt own-post deletion for either feed. Implemented and checked with browser tests.
5. Verify the complete profile-feed flow manually, including likes, comments, deletion, and scrolling.

Preserve server-side authorization and the shared post UI as the feature evolves.

## Recent verification

- On December 13, focused follow and profile route tests passed and backend and frontend TypeScript checks passed. The full suite and full lint were not rerun for the latest changes.
- The developer confirmed that recent toast notifications work. A full two-account follow and unfollow verification remains to be recorded.
- The M8 edge case run passed 44 functional and 3 browser tests. The new cases cover failed post insert cleanup, timestamp ties across three feed pages, profile text limits, a failed text save after an avatar upload, and two orderings of overlapping comment requests. The browser suite ran using locally installed Chrome.
