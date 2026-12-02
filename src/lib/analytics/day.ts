import type { Day, RangeId } from "./types"

/** Every day in analytics is a calendar day in Asia/Jakarta (WIB, UTC+7, no DST). */
const WIB = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

export const wibDay = (at: Date | number): Day => WIB.format(at)

export function addDays(day: Day, n: number): Day {
  const [y, m, d] = day.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** Every day from `from` to `to`, both included. */
export function daysBetween(from: Day, to: Day): Day[] {
  const out: Day[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

export const RANGE_DAYS: Record<RangeId, number> = { "7d": 7, "30d": 30, "90d": 90 }

/** The range ending today, and the same number of days right before it. */
export function rangeOf(range: RangeId, today: Day) {
  const n = RANGE_DAYS[range]
  const from = addDays(today, -(n - 1))
  return { from, to: today, prevFrom: addDays(from, -n), prevTo: addDays(from, -1) }
}
