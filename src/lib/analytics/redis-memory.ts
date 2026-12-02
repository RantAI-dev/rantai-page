import type { Cmd, RedisExec } from "./redis"

type Entry =
  | { type: "hash"; value: Map<string, number> }
  | { type: "hll"; value: Set<string> }
  | { type: "string"; value: number }
  | { type: "set"; value: Set<string> }

/**
 * An in-memory stand-in for the commands in `redis.ts`, for tests and QA
 * previews. It keeps TTLs (without expiring anything) and counts commands.
 */
export function createMemoryRedis() {
  const data = new Map<string, Entry>()
  const ttls = new Map<string, number>()
  const stats = { commands: 0, pipelines: 0 }

  function get<T extends Entry["type"]>(key: string, type: T, make: () => Extract<Entry, { type: T }>["value"]) {
    let e = data.get(key)
    if (!e) {
      e = { type, value: make() } as Entry
      data.set(key, e)
    }
    if (e.type !== type) throw new Error("WRONGTYPE")
    return e.value as Extract<Entry, { type: T }>["value"]
  }
  const peek = (key: string, type: Entry["type"]) => {
    const e = data.get(key)
    return e && e.type === type ? e.value : undefined
  }

  function exec(cmd: Cmd): unknown {
    const [op, ...a] = cmd
    stats.commands++
    switch (op) {
      case "HINCRBY": {
        const h = get(String(a[0]), "hash", () => new Map<string, number>())
        const n = (h.get(String(a[1])) ?? 0) + Number(a[2])
        h.set(String(a[1]), n)
        return n
      }
      case "PFADD": {
        const hll = get(String(a[0]), "hll", () => new Set<string>())
        const before = hll.size
        hll.add(String(a[1]))
        return hll.size > before ? 1 : 0
      }
      case "INCR": {
        const key = String(a[0])
        const n = (peek(key, "string") as number | undefined) ?? 0
        data.set(key, { type: "string", value: n + 1 })
        return n + 1
      }
      case "EXPIRE": {
        const key = String(a[0])
        if (!data.has(key) || ttls.has(key)) return 0
        ttls.set(key, Number(a[1]))
        return 1
      }
      case "HGETALL": {
        const h = peek(String(a[0]), "hash") as Map<string, number> | undefined
        if (!h || h.size === 0) return null
        return Object.fromEntries([...h].map(([k, v]) => [k, String(v)]))
      }
      case "PFCOUNT":
        return (peek(String(a[0]), "hll") as Set<string> | undefined)?.size ?? 0
      case "HDEL": {
        const h = peek(String(a[0]), "hash") as Map<string, number> | undefined
        const had = h?.delete(String(a[1])) ?? false
        if (h && h.size === 0) data.delete(String(a[0]))
        return had ? 1 : 0
      }
      case "SADD": {
        const set = get(String(a[0]), "set", () => new Set<string>())
        const before = set.size
        set.add(String(a[1]))
        return set.size > before ? 1 : 0
      }
      case "SISMEMBER":
        return (peek(String(a[0]), "set") as Set<string> | undefined)?.has(String(a[1])) ? 1 : 0
      case "DEL": {
        let n = 0
        for (const k of a.map(String)) {
          if (data.delete(k)) n++
          ttls.delete(k)
        }
        return n
      }
      default:
        throw new Error(`Unsupported command ${op}`)
    }
  }

  const redis: RedisExec = {
    async run(cmds) {
      stats.pipelines++
      return cmds.map(exec)
    },
  }

  return Object.assign(redis, {
    stats,
    ttls,
    keys: () => [...data.keys()].sort(),
    hash: (key: string) => Object.fromEntries((peek(key, "hash") as Map<string, number> | undefined) ?? []),
    count: (key: string) => (peek(key, "hll") as Set<string> | undefined)?.size ?? 0,
  })
}

export type MemoryRedis = ReturnType<typeof createMemoryRedis>
