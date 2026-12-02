-- Analytics, step 1 (plans/analytics.md). Run once on production, after the
-- owner's OK. It matches the Drizzle tables in src/lib/db/schema.ts exactly,
-- and is safe to run twice. Never use `drizzle-kit push` for this.

CREATE TABLE IF NOT EXISTS "tracked_links" (
  "code" text PRIMARY KEY NOT NULL,
  "design_id" uuid,
  "platform" text NOT NULL,
  "target_url" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "tracked_links"
    ADD CONSTRAINT "tracked_links_design_id_brand_designs_id_fk"
    FOREIGN KEY ("design_id") REFERENCES "public"."brand_designs"("id")
    ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "tracked_links_design_platform_idx"
  ON "tracked_links" USING btree ("design_id", "platform")
  WHERE "tracked_links"."design_id" is not null;

CREATE TABLE IF NOT EXISTS "analytics_pages" (
  "day" date NOT NULL,
  "site" text NOT NULL,
  "path" text NOT NULL,
  "pageviews" integer NOT NULL,
  CONSTRAINT "analytics_pages_day_site_path_pk" PRIMARY KEY ("day", "site", "path")
);

CREATE TABLE IF NOT EXISTS "analytics_entries" (
  "day" date NOT NULL,
  "site" text NOT NULL,
  "source" text NOT NULL,
  "campaign" text DEFAULT '' NOT NULL,
  "path" text NOT NULL,
  "visits" integer NOT NULL,
  CONSTRAINT "analytics_entries_day_site_source_campaign_path_pk"
    PRIMARY KEY ("day", "site", "source", "campaign", "path")
);

CREATE INDEX IF NOT EXISTS "analytics_entries_campaign_idx"
  ON "analytics_entries" USING btree ("campaign", "day");

CREATE TABLE IF NOT EXISTS "analytics_visitors" (
  "day" date NOT NULL,
  "site" text NOT NULL,
  "source" text DEFAULT '*' NOT NULL,
  "visitors" integer NOT NULL,
  CONSTRAINT "analytics_visitors_day_site_source_pk" PRIMARY KEY ("day", "site", "source")
);

CREATE TABLE IF NOT EXISTS "analytics_campaign_visitors" (
  "day" date NOT NULL,
  "campaign" text NOT NULL,
  "visitors" integer NOT NULL,
  CONSTRAINT "analytics_campaign_visitors_day_campaign_pk" PRIMARY KEY ("day", "campaign")
);
