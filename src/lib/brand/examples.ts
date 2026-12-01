/**
 * Finished example posts shown in the brand guide, so the social team sees
 * what "on brand" looks like. The posts themselves are drawn by the guide
 * page; this file holds what they say and where each claim comes from.
 *
 * Only what the products really do: every claim below is copied from the
 * product's own site, named in `source`. No customers, numbers, prices or
 * dates. Sample data inside the mock screens is neutral.
 */

import type { BrandId } from "./tokens"

export interface ExamplePost {
  id: string
  brand: BrandId
  /** A SOCIAL_FORMATS id. */
  format: string
  /** More than one for a carousel. */
  slides: number
  // The title and the ready-to-paste caption live in the `brand` messages
  // (examples.<id>.title / .caption), in English and Indonesian.
  /** Where the headline and claims come from. */
  source: string
}

export const EXAMPLE_POSTS: readonly ExamplePost[] = [
  {
    id: "agents-approval",
    brand: "agents",
    format: "instagram-portrait",
    slides: 1,
    source: "agents.rantai.dev hero and the trust and audit sections",
  },
  {
    id: "claw-install",
    brand: "claw",
    format: "instagram-story",
    slides: 1,
    source: "claw.rantai.dev install section and hero",
  },
  {
    id: "llmops-adapters",
    brand: "llmops",
    format: "instagram-square",
    slides: 1,
    source: "llmops.rantai.dev serve section and FAQ",
  },
  {
    id: "rantai-family",
    brand: "rantai",
    format: "linkedin-post",
    slides: 1,
    source: "rantai.dev hero and the product sites' own one-liners",
  },
  {
    id: "llmops-run",
    brand: "llmops",
    format: "youtube-thumbnail",
    slides: 1,
    source: "llmops.rantai.dev hero and retention section",
  },
  {
    id: "lakehouse-depths",
    brand: "lakehouse",
    format: "linkedin-carousel",
    slides: 3,
    source: "lakehouse.rantai.dev three depths and open source sections",
  },
  {
    id: "claw-always-on",
    brand: "claw",
    format: "x-post",
    slides: 1,
    source: "claw.rantai.dev footer and hero",
  },
  {
    id: "rantai-fde",
    brand: "rantai",
    format: "instagram-square",
    slides: 1,
    source: "rantai.dev process section",
  },
]

/** PNG paths of a post, one per slide. */
export function examplePostFiles(post: ExamplePost): string[] {
  if (post.slides === 1) return [`/brand/posts/${post.id}.png`]
  return Array.from({ length: post.slides }, (_, i) => `/brand/posts/${post.id}-${i + 1}.png`)
}

/** Words the voice guide rules out. */
export const BANNED_COPY = [
  "unlock",
  "seamless",
  "next-generation",
  "next generation",
  "cutting-edge",
  "revolution",
  "empower",
  "game-chang",
] as const
