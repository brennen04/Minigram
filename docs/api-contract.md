# Application Contract and Rules

## Routing Style

AdonisJS owns every application route. Controllers render React pages with Inertia props or redirect after successful mutations. Do not create `/api` endpoints or a frontend API client for normal MiniGram page flows.

Use named routes so Inertia `Link`, `Form`, and router helpers can navigate and submit data without hardcoded URLs. Standard HTTP methods still express intent, and image uploads use `multipart/form-data`.

## Page Routes

```http
GET /                       home
GET /feed                   feed.index (authenticated)
GET /users/:username/posts/:id  users.posts.show (authenticated)
GET /signup                 new_account.create
GET /login                  auth.login.create
GET /users/:username        users.show
```

Page controllers call `inertia.render(page, props)`. The initial request returns the HTML shell and page data; subsequent Inertia visits return an Inertia page response and update the React view without a full reload.

`GET /feed` accepts optional `cursorTime` and `cursorId` together; malformed or incomplete cursors return HTTP 400. The route renders the feed page with posts and `nextCursor`; the client requests additional batches with Inertia when scrolling near the bottom. Browser verification remains pending.

`GET /users/:username/posts/:id` opens an authenticated profile feed at the selected post. The post must belong to the profile. Partial Inertia requests accept `direction` (`newer` or `older`), `cursorTime`, and `cursorId` together; invalid cursors return 400. An optional `commentsPost` loads comments for a post belonging to that profile. Likes, comments, own-caption editing, and own-post deletion are available in both feeds.

`GET /feed?commentsPost=<post id>` also supplies `selectedComments` for the requested post, oldest first. Invalid IDs return 400 and missing posts return 404. Each comment includes its text, author username and current avatar URL (or null), timestamp and whether the session user can delete it. The interface requests this prop when comments are opened and displays initials if the avatar is unavailable.

## Action Routes

### Authentication

```http
POST /signup                new_account.store
POST /login                 auth.login.store
POST /logout                auth.logout
```

### Posts

```http
POST   /posts               posts.store
PATCH  /posts/:id           posts.update
DELETE /posts/:id           posts.destroy
```

Post deletion accepts an optional validated `returnTo` profile-feed path. Deleting that path's selected post redirects to the owner's profile; deleting another post returns to the profile feed. Other values default to `/feed`.

Caption editing requires ownership and accepts an optional caption up to 128 characters. Blank captions are saved as null. It returns to a validated profile-feed path or `/feed`.

### Likes

```http
POST   /posts/:id/likes     likes.store
DELETE /posts/:id/likes     likes.destroy
```

Both actions require a logged-in user and an existing post. The server derives the user ID from the session; repeated likes or unlikes are safe. An optional `returnTo` field accepts a profile-feed path; other values default to `/feed`. The unique user/post constraint prevents duplicate likes. Each feed post includes `likesCount` and `isLikedByCurrentUser`. The shared heart control works in both feeds. If a post is outside the returned batch, its displayed count changes locally and can be temporarily stale under concurrent likes.

### Comments

```http
POST   /posts/:id/comments  comments.store
PATCH  /comments/:id        comments.update
DELETE /comments/:id        comments.destroy
```

Comment actions accept the same optional validated `returnTo` profile-feed path as likes, defaulting to `/feed`. Creation and editing validate content; editing and deletion are restricted to the author.

### Profile and Following

```http
PATCH  /settings/profile    profile.update
POST   /settings/profile/avatar  profile.avatar.store
DELETE /settings/profile/avatar  profile.avatar.destroy
POST   /users/:id/follow    follows.store
DELETE /users/:id/follow    follows.destroy
```

Follow actions require authentication and an existing target user. They use the session user as follower, reject self-following, safely handle repeated requests, and redirect to the target profile.

Profile props include follower and following counts and whether the viewer follows the profile owner. The follow control waits for the server response, shows a loading animation and displays a Sonner confirmation. Profile edits show a success toast; removing a profile photo and deleting a post use a red-accented toast.

Authenticated profile visits may request `followList=followers` or `followList=following`, with an optional positive `afterId` cursor. The `followList` prop returns up to 20 public profiles and a next cursor. Invalid parameters return 400. The profile page loads these lists on demand in a dialog.

Successful action routes normally redirect to an appropriate page or back to the current page. Validation errors and flash messages should be returned through the Inertia workflow rather than a custom JSON error envelope.

## Page-Prop Guidance

Provide each page with the data required for its first useful render. Avoid making the React page issue follow-up requests for basic content. Use transformers or explicit serialization to control which model fields reach the browser and to preserve end-to-end TypeScript types.

Example feed post prop:

```json
{
  "id": 42,
  "imageUrl": "/uploads/example.jpg",
  "caption": "Hello",
  "createdAt": "2026-09-18T08:32:00Z",
  "author": {
    "username": "brennen",
    "avatarUrl": "/uploads/avatar.jpg"
  },
  "likesCount": 17,
  "commentsCount": 3,
  "isLikedByCurrentUser": true
}
```

Share only genuinely global props, such as the authenticated user and one-time flash messages. Keep page-specific data in the corresponding controller response.

## Authentication

Use AdonisJS session/cookie authentication. This is the default architectural decision for the Inertia application because pages and actions are served by the same AdonisJS application and origin. Do not add access tokens or a custom JWT system for browser authentication.

Guest middleware protects registration and login pages. Auth middleware protects logout, settings, post mutations, likes, comments, and follows. The authenticated user may be exposed to React as a typed shared Inertia prop.

## Authorization Rules

The backend is the source of truth. Enforce server-side that users can edit only their own profile, post captions and comments, delete only their own posts and comments, cannot follow themselves, and cannot create duplicate likes or follows. React visibility rules are UX only; they must not replace backend authorization.

## Validation Rules

### Registration

- Required, unique username of 3 to 30 characters
- Username contains only lowercase letters, numbers, and underscores; normalize input to lowercase before persistence
- Optional full name
- Valid and unique email
- Minimum password length

The `/signup` form submits the username through Inertia; the server validates and normalizes it before creating the user. The database also enforces uniqueness. We kept the starter's `/signup` URL because it already works and has no technical disadvantage compared with `/register`.

### Posts

- One required JPEG, PNG, or WebP image, up to 5 MB.
- Optional caption, up to 128 characters.
- `POST /posts` requires authentication and calls `createPostValidator`; the controller checks image signatures, stores a generated filename, and creates a post owned by the session user. It attempts to remove the file if the database insert fails. Success redirects to `/feed`; signature failures use the normal validation error mechanism. The shadcn/ui dialog submits through Inertia and displays errors; browser verification is pending.

### Comments

- Authenticated users can create comments on existing posts. Vine trims and validates non-empty content up to 256 characters; the server derives the author from the session. Only the author may edit or delete a comment. The comments interface sends Inertia actions, displays validation errors, and refreshes the selected discussion and count after success.

### Profile

- Optional full name up to 100 characters and bio up to 64 characters.
- Avatar must be JPEG, PNG, or WebP, up to 5 MB, with a valid image signature.

Choose remaining numeric limits during implementation and document them. Use AdonisJS validators and surface validation messages through Inertia forms.

## Error Handling

Use appropriate HTTP status codes and redirects without leaking stack traces or secrets in production. React pages must present readable validation, authorization, expired-session, and server-failure states. Use Inertia error and flash-message mechanisms before inventing a custom error format.

## Testing Priorities

Prioritize high-value server behavior over coverage percentage:

- Registration, login, logout, and authenticated page protection
- Correct Inertia page components and essential props
- Creating a post and blocking unauthorized post deletion
- Like/unlike and duplicate-like prevention
- Follow/unfollow, duplicate-follow prevention, and self-follow prevention
- Profile ownership rules

Frontend component tests are secondary to core AdonisJS route and authorization behavior for the MVP. Manual end-to-end testing is acceptable before deployment.
