import { NextRequest, NextResponse } from "next/server"

import { getRedirectTarget } from "@/lib/analytics/link-cache"

// A tracked short link (made in Brand Studio): sends the visitor to the
// site with the UTM tags that the collector turns into "this post".
// The lookup is cached for a day, so repeat taps never reach Neon.

export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  let target: string | null = null
  try {
    target = await getRedirectTarget(code)
  } catch {
    target = null
  }
  if (!target) {
    // The site's own not-found page (the proxy sends unknown paths to [...rest]).
    return NextResponse.redirect(new URL("/link-not-found", req.url), 302)
  }
  return NextResponse.redirect(target, { status: 302, headers: { "X-Robots-Tag": "noindex" } })
}
