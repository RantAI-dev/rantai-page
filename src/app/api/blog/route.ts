import { NextRequest, NextResponse } from "next/server";
import {
  getLivePostTags,
  getPosts,
  isValidCursor,
  POSTS_PER_PAGE,
} from "@/lib/blog/posts";

const MAX_QUERY_LENGTH = 64;
const MAX_LIMIT = 24;

// Public data only, so shared caches may keep it. Search terms vary freely, so
// responses are cached at the edge rather than in unstable_cache (which would
// store one entry per distinct term).
const CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=3600";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") || undefined;
  const q = searchParams.get("q")?.trim().slice(0, MAX_QUERY_LENGTH) || undefined;
  const tag = searchParams.get("tag") || undefined;
  const rawLimit = Number.parseInt(searchParams.get("limit") ?? "", 10);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), MAX_LIMIT)
    : POSTS_PER_PAGE;

  // Malformed input is rejected before any database work.
  if (cursor && !isValidCursor(cursor)) {
    return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
  }

  const headers = { "Cache-Control": CACHE_CONTROL };

  // Unknown tags can't match a post: answer from the cached tag list.
  if (tag && !(await getLivePostTags()).includes(tag)) {
    return NextResponse.json({ posts: [], nextCursor: null }, { headers });
  }

  const page = await getPosts({ cursor, query: q, tag, limit });
  return NextResponse.json(page, { headers });
}
