import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";

import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { thumbnailDesigns } from "@/lib/db/schema";

// Covers from the old Thumbnail generator, now view only (Studio → Old
// covers). New covers are Brand Studio designs.
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db
    .select()
    .from(thumbnailDesigns)
    .orderBy(desc(thumbnailDesigns.updatedAt));

  return NextResponse.json(rows);
}
