import { NextRequest, NextResponse } from "next/server"
import { verifyPassword, createToken, COOKIE_NAME } from "@/lib/auth"
import { clientIp } from "@/lib/rate-limit"
import { loginGuard } from "@/lib/login-guard"
import { sleep } from "@/lib/sleep"

const FAILURE_DELAY_MS = 400

const locked = (seconds: number) =>
  NextResponse.json(
    { error: "locked", retryAfter: seconds },
    { status: 429, headers: { "Retry-After": String(seconds) } }
  )

// The CMS has a single admin account, so sign-in takes only the password.
export async function POST(req: NextRequest) {
  const hash = process.env.ADMIN_PASSWORD_HASH
  if (!hash) {
    console.error("[auth] ADMIN_PASSWORD_HASH is not set; sign-in is disabled")
    return NextResponse.json({ error: "unavailable" }, { status: 503 })
  }

  let password: unknown
  try {
    ;({ password } = await req.json())
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 })
  }
  if (typeof password !== "string" || password.length === 0 || password.length > 1024) {
    return NextResponse.json({ error: "invalid" }, { status: 400 })
  }

  const ip = clientIp(req.headers)

  // If the counters can't be read or written, nobody signs in.
  try {
    const wait = await loginGuard.retryAfter(ip)
    if (wait > 0) return locked(wait)

    if (!(await verifyPassword(password, hash))) {
      await sleep(FAILURE_DELAY_MS)
      const lockSeconds = await loginGuard.recordFailure(ip)
      return lockSeconds > 0 ? locked(lockSeconds) : NextResponse.json({ error: "invalid" }, { status: 401 })
    }

    await loginGuard.recordSuccess(ip)
  } catch (err) {
    console.error("[auth] sign-in attempt store failed", err)
    return NextResponse.json({ error: "unavailable" }, { status: 503 })
  }

  const token = await createToken({ email: process.env.ADMIN_EMAIL || "admin" })
  const response = NextResponse.json({ ok: true })
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  })
  return response
}
