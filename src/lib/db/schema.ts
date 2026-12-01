import {
  pgTable,
  text,
  boolean,
  integer,
  jsonb,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import type { ThumbnailDesignConfig } from "@/lib/thumbnail-design"

export const blogPosts = pgTable("blog_posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  content: text("content").notNull(),
  excerpt: text("excerpt").notNull(),
  tag: text("tag").notNull(),
  author: text("author"),
  thumbnail: text("thumbnail"),
  published: boolean("published").notNull().default(true),
  publishedAt: timestamp("published_at"),
  scheduledFor: timestamp("scheduled_for"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export const books = pgTable("books", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url").notNull(),
  url: text("url"),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export const teamMembers = pgTable("team_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  bio: text("bio"),
  imageUrl: text("image_url"),
  linkedin: text("linkedin"),
  github: text("github"),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export const tags = pgTable("tags", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  // Preset key (e.g. "blue") resolved to a gradient in src/lib/tag-colors.ts.
  // Stored as a key — not raw Tailwind classes — so the JIT compiler still
  // sees the gradient classes literally in code.
  color: text("color").notNull().default("slate"),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export const thumbnailDesigns = pgTable("thumbnail_designs", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  previewUrl: text("preview_url"),
  design: jsonb("design").$type<ThumbnailDesignConfig>().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export type BlogPost = typeof blogPosts.$inferSelect
export type NewBlogPost = typeof blogPosts.$inferInsert
export type Book = typeof books.$inferSelect
export type NewBook = typeof books.$inferInsert
export type TeamMember = typeof teamMembers.$inferSelect
export type NewTeamMember = typeof teamMembers.$inferInsert
export type Tag = typeof tags.$inferSelect
export type NewTag = typeof tags.$inferInsert
export type ThumbnailDesign = typeof thumbnailDesigns.$inferSelect
export type NewThumbnailDesign = typeof thumbnailDesigns.$inferInsert

/**
 * Failed sign-in counters. One row per key: `ip:<address>` and `account`.
 * See `src/lib/login-attempts.ts` for the policy.
 */
export const loginAttempts = pgTable("login_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
})
