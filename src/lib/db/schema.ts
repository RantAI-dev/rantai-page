import {
  pgTable,
  text,
  boolean,
  index,
  integer,
  jsonb,
  timestamp,
  uuid,
  date,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

import type { Caption, DesignStyle, StoredSlots } from "@/lib/brand/studio/templates"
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

/**
 * Brand Studio designs: a template filled in for one brand and size. The
 * words and slides live in `slots`, the look in `style`, both validated per
 * template (`lib/brand/studio/templates.ts`) before they are written.
 */
export const brandDesigns = pgTable(
  "brand_designs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().default(""),
    brand: text("brand").notNull(),
    format: text("format").notNull(),
    templateId: text("template_id").notNull(),
    templateVersion: integer("template_version").notNull().default(1),
    slots: jsonb("slots").$type<StoredSlots>().notNull(),
    style: jsonb("style").$type<DesignStyle>().notNull(),
    caption: jsonb("caption").$type<Caption>().notNull(),
    // The last export uploaded for use elsewhere (a blog cover).
    exportUrl: text("export_url"),
    owner: text("owner").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("brand_designs_updated_at_idx").on(t.updatedAt)]
)

// Analytics (plans/analytics.md). Public traffic only ever touches Redis; these
// tables hold the finished days (rolled up once a day) and the tracked links.
// Production tables come from plans/analytics.sql, which must match this file.
// Every `day` is a calendar day in Asia/Jakarta.

/** A short link (`/s/<code>`) that tags visitors with where they came from. */
export const trackedLinks = pgTable(
  "tracked_links",
  {
    code: text("code").primaryKey(),
    designId: uuid("design_id").references(() => brandDesigns.id, { onDelete: "set null" }),
    platform: text("platform").notNull(),
    targetUrl: text("target_url").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // One link per design per platform.
    uniqueIndex("tracked_links_design_platform_idx")
      .on(t.designId, t.platform)
      .where(sql`${t.designId} is not null`),
  ]
)

export const analyticsPages = pgTable(
  "analytics_pages",
  {
    day: date("day", { mode: "string" }).notNull(),
    site: text("site").notNull(),
    path: text("path").notNull(),
    pageviews: integer("pageviews").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.site, t.path] })]
)

export const analyticsEntries = pgTable(
  "analytics_entries",
  {
    day: date("day", { mode: "string" }).notNull(),
    site: text("site").notNull(),
    source: text("source").notNull(),
    campaign: text("campaign").notNull().default(""),
    path: text("path").notNull(),
    visits: integer("visits").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.day, t.site, t.source, t.campaign, t.path] }),
    index("analytics_entries_campaign_idx").on(t.campaign, t.day),
  ]
)

/** Unique visitors per day: source `*` is the site's total. */
export const analyticsVisitors = pgTable(
  "analytics_visitors",
  {
    day: date("day", { mode: "string" }).notNull(),
    site: text("site").notNull(),
    source: text("source").notNull().default("*"),
    visitors: integer("visitors").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.site, t.source] })]
)

export const analyticsCampaignVisitors = pgTable(
  "analytics_campaign_visitors",
  {
    day: date("day", { mode: "string" }).notNull(),
    campaign: text("campaign").notNull(),
    visitors: integer("visitors").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.campaign] })]
)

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
export type BrandDesign = typeof brandDesigns.$inferSelect
export type NewBrandDesign = typeof brandDesigns.$inferInsert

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
