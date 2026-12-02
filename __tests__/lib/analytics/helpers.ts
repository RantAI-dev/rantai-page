import { readFileSync } from "node:fs"
import path from "node:path"
import { PGlite } from "@electric-sql/pglite"
import { drizzle } from "drizzle-orm/pglite"

import * as schema from "@/lib/db/schema"
import type { AnalyticsDb } from "@/lib/analytics/links"

/** A real Postgres (PGlite) with the production SQL from plans/analytics.sql applied. */
export async function createTestDb() {
  const client = new PGlite()
  await client.exec(`create table brand_designs (
    id uuid primary key default gen_random_uuid(),
    name text not null default '',
    brand text not null)`)
  await client.exec(readFileSync(path.join(process.cwd(), "plans/analytics.sql"), "utf8"))
  const db = drizzle(client, { schema }) as unknown as AnalyticsDb
  return { db, client }
}

export async function addDesign(client: PGlite, name: string, brand = "agents") {
  const res = await client.query<{ id: string }>("insert into brand_designs (name, brand) values ($1, $2) returning id", [name, brand])
  return res.rows[0].id
}

export const SECRET = "test-secret-test-secret"
export const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1"

export function beaconBody(b: { s: string; p: string; r?: string; u?: [string, string] }) {
  return JSON.stringify(b)
}
