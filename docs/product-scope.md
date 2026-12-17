# Product Scope

## MVP Features

### Authentication

- Register
- Login
- Logout
- Persist authenticated session across refreshes

### Profiles

- View profile
- Edit own profile
- Set avatar
- Set short bio
- View user's posts
- View follower/following counts

### Posts

- Create post
- Upload exactly one image
- Optional caption
- View posts
- Edit own post caption
- Delete own post

### Feed

- Reverse chronological order
- Show all users' posts in the MVP
- No recommendation algorithm

### Likes

- Like post
- Unlike post
- Show like count
- Prevent duplicate likes

### Comments

- Add comment
- View comments
- Edit own comment
- Delete own comment

### Following

- Follow user
- Unfollow user
- Show follower/following counts
- View follower and following lists on authenticated profile pages
- Prevent self-follow
- Prevent duplicate follows

## Explicit Non-Goals

Do not implement the following unless the project scope is explicitly expanded:

- Stories, reels, direct messages, live chat, or video upload
- Push or email notifications
- Recommendation engine, hashtags, mentions, saved posts, or advanced search
- Private accounts, social login, content moderation, admin dashboard, or multi-image posts
- Microservices, server-side rendering, distributed queues, event-driven architecture, Kubernetes, or Redis without a concrete need
- Redux unless application complexity justifies it

## Milestones

### M1 - Foundation

- Initialize one AdonisJS application with React and Inertia
- Configure TypeScript, SQLite, Vite, Tailwind CSS, shadcn/ui, ESLint, and Prettier
- Understand the AdonisJS/Inertia project structure and initial request lifecycle

### M2 - Authentication

- Create users table and model
- Configure AdonisJS session authentication
- Implement register, login, and logout
- Add guest/auth middleware and a typed shared authenticated-user prop

### M3 - Posts

- Create posts table and model
- Validate one image and an optional caption (implemented in the upload route)
- Configure local upload and SQLite paths for a future persistent volume; verify defaults and invalid configuration
- Implement authenticated upload and post creation, including cleanup on failure; test with real image files
- Build the create-post form and display validation errors
- Implement own-post deletion and image cleanup
- Edit own post caption; comment editing remains a separate step

### M4 - Feed

- Connect the cursor-based feed query to typed Inertia props and scrolling
- Build `PostCard` and feed page
- Add loading and empty states

### M5 - Social Interaction

- Implement likes and comments

### M6 - Profiles

- Implement profile routes, controller props, and profile page
- Implement own-profile editing and avatars

### M7 - Following

- Create follows table and model
- Implement follow/unfollow actions, counts, and Inertia integration
- Display paginated follower and following lists with links to profiles

### M8 - Quality

- Complete validation, error handling, responsive design, accessibility pass, and core tests

### M9 - Deployment

- Evaluate Railway's free service and persistent volume, including current limits and eligibility
- Configure one app instance, persistent SQLite and image paths, secrets, HTTPS, and migrations
- Deploy and verify signup, login, image upload, and feed
- Restart and redeploy; confirm the database and image survive, and test a backup and restore
- Document setup, free-tier usage, sleep behavior, limitations, and recovery; revisit storage if the volume is unsuitable

### M10 - Portfolio Polish

- Complete README, architecture diagram, screenshots, demo account, deployed URL, technical decisions, and known limitations

## Definition of Done

The MVP is complete when a new user can:

1. Register and log in.
2. Remain authenticated after refresh.
3. Edit their profile and upload an image post.
4. Browse the feed, like or unlike posts, and comment.
5. View another user's profile and follow or unfollow them.
6. Delete their own post and log out.

It must also block unauthorized resource modification, handle validation failures cleanly, work at desktop and mobile sizes, use Inertia navigation and form submissions, avoid a separate public REST API for normal page flows, store images outside SQLite, include setup instructions, and be demonstrable from a clean account.

## Decisions Still Open

Resolve these only when implementation requires them. Choose the simplest option that satisfies the MVP, document the decision, and avoid unrelated architecture changes.

- Production image-storage provider
- Deployment provider
- Feed scrolling interaction and error recovery
- Remaining validation limits for comments and profiles
- Public-profile visibility for unauthenticated users
- Whether the feed stays global or becomes followed-users only after the MVP
