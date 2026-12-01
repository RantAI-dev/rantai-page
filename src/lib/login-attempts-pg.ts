import { sql } from "drizzle-orm"
import { db } from "@/lib/db"
import type { AttemptRule, AttemptStore } from "./login-attempts"

type Row = Record<string, unknown>
const rowsOf = (result: unknown): Row[] =>
  (Array.isArray(result) ? result : (result as { rows?: Row[] }).rows) ?? []

/** Attempt counters in the `login_attempts` table. Every statement is a single atomic query. */
export function createPgStore(): AttemptStore {
  return {
    async lockedFor(keys) {
      const result = await db.execute(sql`
        select coalesce(max(ceil(extract(epoch from (locked_until - now())))), 0) as secs
        from login_attempts
        where key in (${sql.join(keys.map((k) => sql`${k}`), sql`, `)})
          and locked_until > now()`)
      return Number(rowsOf(result)[0]?.secs ?? 0)
    },

    async fail(key, rule: AttemptRule) {
      const windowSecs = rule.windowMs / 1000
      const lockSecs = rule.lockMs / 1000
      // A stale window starts over at 1; otherwise the count goes up by one.
      // Reaching the limit sets the lock.
      const result = await db.execute(sql`
        insert into login_attempts as a (key, count, window_start, locked_until)
        values (${key}, 1, now(),
          case when ${rule.limit}::int <= 1 then now() + make_interval(secs => ${lockSecs}::double precision) end)
        on conflict (key) do update set
          count = case when a.window_start < now() - make_interval(secs => ${windowSecs}::double precision)
                       then 1 else a.count + 1 end,
          window_start = case when a.window_start < now() - make_interval(secs => ${windowSecs}::double precision)
                              then now() else a.window_start end,
          locked_until = case
            when (case when a.window_start < now() - make_interval(secs => ${windowSecs}::double precision)
                       then 1 else a.count + 1 end) >= ${rule.limit}::int
            then now() + make_interval(secs => ${lockSecs}::double precision)
            else a.locked_until end
        returning coalesce(ceil(extract(epoch from (locked_until - now()))), 0) as secs`)
      return Math.max(0, Number(rowsOf(result)[0]?.secs ?? 0))
    },

    async reset(key) {
      await db.execute(sql`delete from login_attempts where key = ${key}`)
    },
  }
}
