# Current Project State

**Reviewed:** 2026-12-13

**Status:** The project is finished and deployed, as confirmed by the developer. Core authentication, posts, feed, likes, comments, profiles, and following are implemented. Further quality work is optional.

The developer reports that the application has been deployed successfully. [Open the live application](https://shorturl.at/qZIUX). The live deployment and its storage configuration have not been independently verified in this documentation update.

The root `start:railway` script runs compiled migrations and starts the compiled server. Local preparation verified the production build and migrations against a temporary SQLite database. Backup and restart persistence can be checked as future operational work.

The shared header uses the MiniGram logo beside the home link, and the browser tab references the same image as its icon.

## Milestone Progress

| Milestone | Status | Evidence and remaining work |
| --- | --- | --- |
| M1 Foundation | Implemented | AdonisJS, React, Inertia, TypeScript, SQLite, Tailwind, shadcn/ui, ESLint, and Prettier are configured. |
| M2 Authentication | Implemented; further manual verification useful | Signup, login, logout, session authentication, route protection, and username validation are present. Check signup and rendered errors in a browser. |
| M3 Posts | Implemented; verification remains | Authenticated image upload and own-post deletion are present, including server validation, ownership checks, related-record deletion, and file cleanup. Check invalid uploads and the complete flow in a browser. |
| M4 Feed | Implemented; browser verification remains | The authenticated global feed shows newest posts first, loads batches of 20 with a cursor, and has empty, loading, and retry states. Check scrolling past 20 posts in a browser. |
| M5 Social interaction | Implemented; further manual verification useful | Likes, unlikes, comment creation, and author-only comment editing and deletion are present. The developer previously confirmed the comment flow; verify likes with two accounts. |
| M6 Profiles | Implemented; verification remains | Authenticated profiles show posts, bio and avatar. Owners can edit their name, bio and avatar in a dialog. Verify upload, removal and combined save; profile posts load without pagination. |
| M7 Following | Implemented; further manual verification useful | Profiles show follower and following counts, follow/unfollow controls, and paginated lists linking to profiles. Focused browser tests cover list navigation, pagination, and retry behavior. |
| M8 Quality | Future improvements | Functional and browser tests cover core flows and selected failure cases. Further accessibility, responsive, and browser checks are optional future work. |
| M9 Deployment | Completed for now | The developer reports a successful deployment; the live link is in the README. Storage and backup behavior have not been independently verified here. |
| M10 Portfolio polish | Completed for this portfolio version | The README presents the live app, tech stack, features, and engineering decisions. Screenshots and a demo account could be added later. |

## Current Implementation Notes

- Image files live outside SQLite. Posts and avatars store paths; public uploads use UUID filenames. Database and file operations are not atomic, so failed cleanup or a crash can leave orphaned files.
- Profile text updates derive the owner from the session. Names are limited to 100 characters and bios to 64. The avatar actions accept JPEG, PNG, or WebP files up to 5 MB and check their signatures.
- Profile pages require authentication. Follower and following counts are calculated from indexed follow relationships; either count opens a paginated list of public profiles. The global feed includes posts from all users.
- The feed is global. Comments are loaded on demand; both comments and profile posts currently have no pagination.
- Profile photo and text updates use separate requests. A photo update can succeed even if the text update subsequently fails.
- Profile thumbnails open a profile-specific feed at the selected post, with newer and older posts loaded while scrolling. Likes, comments, and own-post deletion work on both feeds.
- Owners can edit or clear captions from the post menu in either feed. Comment authors can edit their text inline in either feed. Browser verification of caption editing remains to be done.
- The landing page presents a purple, lavender, and orange hero with a generated image, decorative heart and comment bubbles, and account or feed navigation.
- Login and sign-up use centered forms styled to match the landing page. Sign-up labels the optional full name and explains that the other fields are required. The header uses the same brand styling across pages.
- On narrow screens, the main content and header use smaller side spacing, and post controls can wrap. A browser check covers the authenticated header and post controls at 320, 340, and 390 CSS pixels.

## Verification on 2026-12-12

- Full functional suite: **39 passed** using Node 24.24.0. The test server reported that Vite WebSocket port 24678 was already in use, but the suite completed successfully. An image cleanup error was logged by a test exercising that failure path.
- Backend and frontend TypeScript checks: **passed** using Node 24.24.0.
- Full lint: **failed with 41 errors**, including formatting errors in `inertia/components/ui/button.tsx` and `tests/functional/comments_route.spec.ts`, and `@unicorn/no-await-expression-member` errors in functional tests.
- The default `node` command did not find a configured Node version satisfying the project's `>=24` requirement; the checks used the bundled Node runtime explicitly.
- These historical checks do not cover every browser or accessibility scenario. Prior manual confirmation covered login, session refresh, logout, comments, and post deletion.

## Possible Future Improvements

Possible follow-up work includes additional accessibility and responsive checks, verifying storage persistence and backups, and adding screenshots or a demo account to the README.

## Recent verification

- Comment editing: focused route test, three comment browser tests, backend and frontend type checks, and lint for changed TypeScript files passed on December 17. The browser test covers the desktop feed; manual mobile and profile-feed checks remain useful.
- Caption editing: focused route test, backend and frontend type checks, and lint for changed TypeScript files passed on December 17. Browser verification remains.
- On December 13, focused follow and profile route tests passed and backend and frontend TypeScript checks passed. The full suite and full lint were not rerun for the latest changes.
- The developer confirmed that recent toast notifications work. A full two-account follow and unfollow verification remains to be recorded.
- The M8 edge case run passed 44 functional and 3 browser tests. The new cases cover failed post insert cleanup, timestamp ties across three feed pages, profile text limits, a failed text save after an avatar upload, and two orderings of overlapping comment requests. The browser suite ran using locally installed Chrome.
- Focused follower-list tests passed for relationship direction, pagination, profile navigation, empty and error states, retry, and invalid parameters. The full suite was not rerun for that change.
