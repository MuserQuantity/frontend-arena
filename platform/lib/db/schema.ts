import {
  boolean,
  customType,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

// --- Better Auth tables (camelCase columns are Better Auth defaults) --------

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- App tables ---------------------------------------------------------------

export const apiKeys = pgTable('api_keys', {
  userId: text('userId').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
  keyHash: text('keyHash').notNull().unique(),
  keyEncrypted: text('keyEncrypted'),
  suffix: text('suffix').notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const models = pgTable('models', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  vendor: text('vendor').notNull().default(''),
  icon: text('icon').notNull().default(''),
  color: text('color').notNull().default('#71717a'),
  releaseDate: text('releaseDate').notNull().default(''),
  description: text('description').notNull().default(''),
  status: text('status').notNull().default('active'),
  sortOrder: integer('sortOrder').notNull().default(0),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const modelRequests = pgTable('model_requests', {
  id: serial('id').primaryKey(),
  userId: text('userId').notNull(),
  name: text('name').notNull(),
  vendor: text('vendor').notNull().default(''),
  url: text('url').notNull().default(''),
  note: text('note').notNull().default(''),
  status: text('status').notNull().default('pending'),
  modelId: text('modelId'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const prompts = pgTable('prompts', {
  id: serial('id').primaryKey(),
  publicId: uuid('publicId').defaultRandom().notNull().unique(),
  ownerId: text('ownerId').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull().default(''),
  body: text('body').notNull(),
  category: text('category').notNull().default('官网与落地页'),
  timeLimitSec: integer('timeLimitSec').notNull().default(3600),
  platformStatus: text('platformStatus').notNull().default('none'),
  sortOrder: integer('sortOrder').notNull().default(0),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' })

export const results = pgTable('results', {
  id: serial('id').primaryKey(),
  publicId: uuid('publicId').defaultRandom().notNull().unique(),
  userId: text('userId').notNull(),
  promptId: integer('promptId').notNull(),
  modelId: text('modelId').notNull(),
  html: text('html').notNull(),
  thumbnail: bytea('thumbnail'),
  durationSec: integer('durationSec').notNull(),
  /** Harness the result was generated with, such as Claude Code. */
  agent: text('agent').notNull().default(''),
  effort: text('effort').notNull().default(''),
  provider: text('provider').notNull().default(''),
  notes: text('notes').notNull().default(''),
  platformStatus: text('platformStatus').notNull().default('none'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export type HarnessCheck = {
  id: string
  label: string
  pass: boolean
  severity: 'hard' | 'soft' | 'ai'
  detail: string
}

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(),
  targetId: integer('targetId').notNull(),
  userId: text('userId').notNull(),
  status: text('status').notNull().default('queued'),
  aiVerdict: text('aiVerdict'),
  aiConfidence: real('aiConfidence'),
  aiSummary: text('aiSummary').notNull().default(''),
  aiChecks: jsonb('aiChecks').$type<HarnessCheck[]>().notNull().default([]),
  aiModel: text('aiModel').notNull().default(''),
  aiError: text('aiError').notNull().default(''),
  decidedBy: text('decidedBy'),
  reviewNote: text('reviewNote').notNull().default(''),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  decidedAt: timestamp('decidedAt'),
})

export const reviewEvents = pgTable('review_events', {
  id: serial('id').primaryKey(),
  reviewId: integer('reviewId').notNull(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  note: text('note').notNull().default(''),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})
