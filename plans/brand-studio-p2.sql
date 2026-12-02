-- Brand Studio, P2: the table for saved designs.
-- Generated offline with `drizzle-kit generate` from src/lib/db/schema.ts
-- (brandDesigns), not pushed. Apply once on Neon prod, after the owner's OK
-- and before the P2 code is merged. Additive only: nothing else changes.
BEGIN;

CREATE TABLE "brand_designs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"brand" text NOT NULL,
	"format" text NOT NULL,
	"template_id" text NOT NULL,
	"template_version" integer DEFAULT 1 NOT NULL,
	"slots" jsonb NOT NULL,
	"style" jsonb NOT NULL,
	"caption" jsonb NOT NULL,
	"export_url" text,
	"owner" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX "brand_designs_updated_at_idx" ON "brand_designs" USING btree ("updated_at");

COMMIT;

-- Check: SELECT count(*) FROM brand_designs;  -- 0
-- Undo (only while empty): DROP TABLE "brand_designs";
