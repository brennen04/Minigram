/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

const placeholder: any = {}

const routes = {
  'home': {
    methods: ["GET","HEAD"],
    pattern: '/',
    tokens: [{"old":"/","type":0,"val":"/","end":""}],
    types: placeholder as Registry['home']['types'],
  },
  'uploads.show': {
    methods: ["GET","HEAD"],
    pattern: '/uploads/:filename',
    tokens: [{"old":"/uploads/:filename","type":0,"val":"uploads","end":""},{"old":"/uploads/:filename","type":1,"val":"filename","end":""}],
    types: placeholder as Registry['uploads.show']['types'],
  },
  'new_account.create': {
    methods: ["GET","HEAD"],
    pattern: '/signup',
    tokens: [{"old":"/signup","type":0,"val":"signup","end":""}],
    types: placeholder as Registry['new_account.create']['types'],
  },
  'new_account.store': {
    methods: ["POST"],
    pattern: '/signup',
    tokens: [{"old":"/signup","type":0,"val":"signup","end":""}],
    types: placeholder as Registry['new_account.store']['types'],
  },
  'session.create': {
    methods: ["GET","HEAD"],
    pattern: '/login',
    tokens: [{"old":"/login","type":0,"val":"login","end":""}],
    types: placeholder as Registry['session.create']['types'],
  },
  'session.store': {
    methods: ["POST"],
    pattern: '/login',
    tokens: [{"old":"/login","type":0,"val":"login","end":""}],
    types: placeholder as Registry['session.store']['types'],
  },
  'feed.index': {
    methods: ["GET","HEAD"],
    pattern: '/feed',
    tokens: [{"old":"/feed","type":0,"val":"feed","end":""}],
    types: placeholder as Registry['feed.index']['types'],
  },
  'profile.update': {
    methods: ["PATCH"],
    pattern: '/settings/profile',
    tokens: [{"old":"/settings/profile","type":0,"val":"settings","end":""},{"old":"/settings/profile","type":0,"val":"profile","end":""}],
    types: placeholder as Registry['profile.update']['types'],
  },
  'profile.avatar.store': {
    methods: ["POST"],
    pattern: '/settings/profile/avatar',
    tokens: [{"old":"/settings/profile/avatar","type":0,"val":"settings","end":""},{"old":"/settings/profile/avatar","type":0,"val":"profile","end":""},{"old":"/settings/profile/avatar","type":0,"val":"avatar","end":""}],
    types: placeholder as Registry['profile.avatar.store']['types'],
  },
  'profile.avatar.destroy': {
    methods: ["DELETE"],
    pattern: '/settings/profile/avatar',
    tokens: [{"old":"/settings/profile/avatar","type":0,"val":"settings","end":""},{"old":"/settings/profile/avatar","type":0,"val":"profile","end":""},{"old":"/settings/profile/avatar","type":0,"val":"avatar","end":""}],
    types: placeholder as Registry['profile.avatar.destroy']['types'],
  },
  'users.show': {
    methods: ["GET","HEAD"],
    pattern: '/users/:username',
    tokens: [{"old":"/users/:username","type":0,"val":"users","end":""},{"old":"/users/:username","type":1,"val":"username","end":""}],
    types: placeholder as Registry['users.show']['types'],
  },
  'users.posts.show': {
    methods: ["GET","HEAD"],
    pattern: '/users/:username/posts/:id',
    tokens: [{"old":"/users/:username/posts/:id","type":0,"val":"users","end":""},{"old":"/users/:username/posts/:id","type":1,"val":"username","end":""},{"old":"/users/:username/posts/:id","type":0,"val":"posts","end":""},{"old":"/users/:username/posts/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['users.posts.show']['types'],
  },
  'follows.store': {
    methods: ["POST"],
    pattern: '/users/:id/follow',
    tokens: [{"old":"/users/:id/follow","type":0,"val":"users","end":""},{"old":"/users/:id/follow","type":1,"val":"id","end":""},{"old":"/users/:id/follow","type":0,"val":"follow","end":""}],
    types: placeholder as Registry['follows.store']['types'],
  },
  'follows.destroy': {
    methods: ["DELETE"],
    pattern: '/users/:id/follow',
    tokens: [{"old":"/users/:id/follow","type":0,"val":"users","end":""},{"old":"/users/:id/follow","type":1,"val":"id","end":""},{"old":"/users/:id/follow","type":0,"val":"follow","end":""}],
    types: placeholder as Registry['follows.destroy']['types'],
  },
  'session.destroy': {
    methods: ["POST"],
    pattern: '/logout',
    tokens: [{"old":"/logout","type":0,"val":"logout","end":""}],
    types: placeholder as Registry['session.destroy']['types'],
  },
  'posts.store': {
    methods: ["POST"],
    pattern: '/posts',
    tokens: [{"old":"/posts","type":0,"val":"posts","end":""}],
    types: placeholder as Registry['posts.store']['types'],
  },
  'posts.update': {
    methods: ["PATCH"],
    pattern: '/posts/:id',
    tokens: [{"old":"/posts/:id","type":0,"val":"posts","end":""},{"old":"/posts/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['posts.update']['types'],
  },
  'posts.destroy': {
    methods: ["DELETE"],
    pattern: '/posts/:id',
    tokens: [{"old":"/posts/:id","type":0,"val":"posts","end":""},{"old":"/posts/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['posts.destroy']['types'],
  },
  'comments.store': {
    methods: ["POST"],
    pattern: '/posts/:id/comments',
    tokens: [{"old":"/posts/:id/comments","type":0,"val":"posts","end":""},{"old":"/posts/:id/comments","type":1,"val":"id","end":""},{"old":"/posts/:id/comments","type":0,"val":"comments","end":""}],
    types: placeholder as Registry['comments.store']['types'],
  },
  'comments.update': {
    methods: ["PATCH"],
    pattern: '/comments/:id',
    tokens: [{"old":"/comments/:id","type":0,"val":"comments","end":""},{"old":"/comments/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['comments.update']['types'],
  },
  'comments.destroy': {
    methods: ["DELETE"],
    pattern: '/comments/:id',
    tokens: [{"old":"/comments/:id","type":0,"val":"comments","end":""},{"old":"/comments/:id","type":1,"val":"id","end":""}],
    types: placeholder as Registry['comments.destroy']['types'],
  },
  'likes.store': {
    methods: ["POST"],
    pattern: '/posts/:id/likes',
    tokens: [{"old":"/posts/:id/likes","type":0,"val":"posts","end":""},{"old":"/posts/:id/likes","type":1,"val":"id","end":""},{"old":"/posts/:id/likes","type":0,"val":"likes","end":""}],
    types: placeholder as Registry['likes.store']['types'],
  },
  'likes.destroy': {
    methods: ["DELETE"],
    pattern: '/posts/:id/likes',
    tokens: [{"old":"/posts/:id/likes","type":0,"val":"posts","end":""},{"old":"/posts/:id/likes","type":1,"val":"id","end":""},{"old":"/posts/:id/likes","type":0,"val":"likes","end":""}],
    types: placeholder as Registry['likes.destroy']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
