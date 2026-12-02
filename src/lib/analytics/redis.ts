import { Redis } from "@upstash/redis"

/**
 * The few Redis commands analytics uses, run as one pipeline (one HTTP round
 * trip, one result per command). `EXPIRE` always means `EXPIRE key secs NX`.
 *
 *   HINCRBY key field by   PFADD key element   INCR key   EXPIRE key secs
 *   HGETALL key            PFCOUNT key         HDEL key field   DEL key...
 *   SADD key member        SISMEMBER key member
 */
export type Cmd = readonly [op: string, ...args: (string | number)[]]

export interface RedisExec {
  run(cmds: Cmd[]): Promise<unknown[]>
}

/**
 * `HGETALL` answers null, an object of strings, or (the raw REST reply, which
 * the Upstash client passes through when it does not deserialise) a flat list
 * `[field, value, field, value, ...]`; this is always an object.
 */
export function asHash(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {}
  if (Array.isArray(value)) {
    const out: Record<string, string> = {}
    for (let i = 0; i + 1 < value.length; i += 2) out[String(value[i])] = String(value[i + 1])
    return out
  }
  return value as Record<string, string>
}

export const asNumber = (value: unknown): number => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Vercel's Upstash integration sets KV_REST_*; a direct Upstash database sets UPSTASH_REDIS_REST_*. */
export function redisEnv(env: NodeJS.ProcessEnv = process.env): { url: string; token: string } | null {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? { url, token } : null
}

export function createUpstashExec(url: string, token: string): RedisExec {
  const redis = new Redis({ url, token, automaticDeserialization: false, retry: { retries: 1 } })
  return {
    async run(cmds) {
      if (cmds.length === 0) return []
      const p = redis.pipeline()
      for (const [op, ...a] of cmds) {
        switch (op) {
          case "HINCRBY": p.hincrby(String(a[0]), String(a[1]), Number(a[2])); break
          case "PFADD": p.pfadd(String(a[0]), String(a[1])); break
          case "INCR": p.incr(String(a[0])); break
          case "EXPIRE": p.expire(String(a[0]), Number(a[1]), "NX"); break
          case "HGETALL": p.hgetall(String(a[0])); break
          case "PFCOUNT": p.pfcount(String(a[0])); break
          case "HDEL": p.hdel(String(a[0]), String(a[1])); break
          case "SADD": p.sadd(String(a[0]), String(a[1])); break
          case "SISMEMBER": p.sismember(String(a[0]), String(a[1])); break
          case "DEL": p.del(...a.map(String)); break
          default: throw new Error(`Unsupported command ${op}`)
        }
      }
      return p.exec()
    },
  }
}

let shared: RedisExec | null | undefined

/** The Redis for this deployment, or null when no env is set (the collector then no-ops). */
export function getRedis(): RedisExec | null {
  if (shared === undefined) {
    const env = redisEnv()
    shared = env ? createUpstashExec(env.url, env.token) : null
  }
  return shared
}
