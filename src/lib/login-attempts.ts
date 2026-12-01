/**
 * Sign-in attempt limits for the single admin account.
 *
 * Failed attempts are counted per client IP and for the account as a whole.
 * When a key reaches its limit inside the window it is locked for
 * `lockMs`. The counters live in a store: Postgres in production
 * (`login-attempts-pg.ts`), memory in tests.
 */

export type AttemptRule = { limit: number; windowMs: number; lockMs: number }

export type AttemptStore = {
  /** Seconds the longest active lock on any of the keys still has to run (0 if none). */
  lockedFor(keys: string[]): Promise<number>
  /** Counts one failure atomically. Returns the seconds the key is now locked for (0 if not). */
  fail(key: string, rule: AttemptRule): Promise<number>
  /** Forgets the key. */
  reset(key: string): Promise<void>
}

export const IP_RULE: AttemptRule = { limit: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 }
export const ACCOUNT_RULE: AttemptRule = { limit: 20, windowMs: 15 * 60_000, lockMs: 15 * 60_000 }
export const ACCOUNT_KEY = "account"

export const ipKey = (ip: string) => `ip:${ip}`

export function createLoginGuard(store: AttemptStore) {
  return {
    /** Seconds until this client may try again; 0 means it may try now. */
    retryAfter(ip: string) {
      return store.lockedFor([ipKey(ip), ACCOUNT_KEY])
    },
    /** Counts a failed attempt. Returns the lock seconds the attempt caused (0 if none). */
    async recordFailure(ip: string) {
      const [a, b] = await Promise.all([
        store.fail(ipKey(ip), IP_RULE),
        store.fail(ACCOUNT_KEY, ACCOUNT_RULE),
      ])
      return Math.max(a, b)
    },
    /** A success clears the client's own counter. The account counter is left to expire. */
    recordSuccess(ip: string) {
      return store.reset(ipKey(ip))
    },
  }
}

export type LoginGuard = ReturnType<typeof createLoginGuard>

/** An in-memory store with the same rules as the SQL one, for tests. */
export function createMemoryStore(now: () => number = Date.now): AttemptStore {
  const rows = new Map<string, { count: number; windowStart: number; lockedUntil: number }>()
  const left = (until: number) => Math.max(0, Math.ceil((until - now()) / 1000))
  return {
    async lockedFor(keys) {
      return Math.max(0, ...keys.map((k) => left(rows.get(k)?.lockedUntil ?? 0)))
    },
    async fail(key, rule) {
      const t = now()
      let row = rows.get(key)
      if (!row || row.windowStart + rule.windowMs <= t) {
        row = { count: 0, windowStart: t, lockedUntil: row?.lockedUntil ?? 0 }
      }
      row.count++
      if (row.count >= rule.limit) row.lockedUntil = t + rule.lockMs
      rows.set(key, row)
      return left(row.lockedUntil)
    },
    async reset(key) {
      rows.delete(key)
    },
  }
}
