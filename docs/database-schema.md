# Database Schema

SQLite is the local-development and MVP database. Keep persistence logic database-agnostic enough to support a later PostgreSQL migration. Prefer migrations over manual database changes, and use database constraints for invariants that belong in the database.

## `users`

```text
id
username
full_name
email
password
bio
avatar_url
created_at
updated_at
```

Constraints: unique `email`; unique `username`. `full_name`, `bio`, and `avatar_url` are optional. `username` is the public profile identifier used by `/users/:username`.

### Implementation order

The initial users migration created `full_name`, `email`, and `password`; a subsequent migration added a required, unique `username`. Existing users receive `user_<id>` placeholders so their accounts remain usable. A profile migration adds nullable `bio` and `avatar_url`. The agreed bio limit is 64 characters; SQLite does not enforce the declared string length, so the future profile validator must enforce it.

## `posts`

```text
id
user_id
image_url
caption
created_at
updated_at
```

Foreign key: `user_id -> users.id`.

Implemented in the posts migration: `user_id` and `image_url` are required, `caption` is optional, and `user_id` has a foreign key and index. `image_url` holds a path or URL; image bytes stay outside SQLite. Lucid exposes `Post.author` and `User.posts`. Upload validation and ownership checks belong to later application steps.

## `comments`

```text
id
user_id
post_id
content
created_at
updated_at
```

Foreign keys: `user_id -> users.id`; `post_id -> posts.id`.

Implemented with required author, post, content and creation timestamp, plus an optional update timestamp. Indexes support looking up a post's comments and an author's comments. Lucid relates each comment to its author and post. The server validator enforces non-empty text up to 256 characters; SQLite's `text` column does not enforce this limit. Deletion is restricted to the author by the server.

## `likes`

```text
user_id
post_id
created_at
```

Constraint: unique `(user_id, post_id)`.

Implemented as a join table with required foreign keys to `users` and `posts`, a creation timestamp, a unique user/post pair, and an index on `post_id` for later post-like counts. The count can be computed from rows; no cached count is stored on `posts`. Authenticated like/unlike routes use the session user; counts and the feed UI remain to be implemented.

## `follows`

```text
follower_id
following_id
created_at
```

Constraints: unique `(follower_id, following_id)`; application rule `follower_id != following_id`.

The migration stores both user references and indexes the followed user for follower lookups. The unique pair also indexes lookups by follower. Counts will be calculated from the relationship rows; self-follow prevention belongs to the action layer.
