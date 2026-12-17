/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  home: typeof routes['home']
  uploads: {
    show: typeof routes['uploads.show']
  }
  newAccount: {
    create: typeof routes['new_account.create']
    store: typeof routes['new_account.store']
  }
  session: {
    create: typeof routes['session.create']
    store: typeof routes['session.store']
    destroy: typeof routes['session.destroy']
  }
  feed: {
    index: typeof routes['feed.index']
  }
  profile: {
    update: typeof routes['profile.update']
    avatar: {
      store: typeof routes['profile.avatar.store']
      destroy: typeof routes['profile.avatar.destroy']
    }
  }
  users: {
    show: typeof routes['users.show']
    posts: {
      show: typeof routes['users.posts.show']
    }
  }
  follows: {
    store: typeof routes['follows.store']
    destroy: typeof routes['follows.destroy']
  }
  posts: {
    store: typeof routes['posts.store']
    update: typeof routes['posts.update']
    destroy: typeof routes['posts.destroy']
  }
  comments: {
    store: typeof routes['comments.store']
    update: typeof routes['comments.update']
    destroy: typeof routes['comments.destroy']
  }
  likes: {
    store: typeof routes['likes.store']
    destroy: typeof routes['likes.destroy']
  }
}
