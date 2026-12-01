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
  /** What the post shows, in a few words. */
  title: string
  /** Ready to paste under the post. */
  caption: string
  /** Where the headline and claims come from. */
  source: string
}

export const EXAMPLE_POSTS: readonly ExamplePost[] = [
  {
    id: "agents-approval",
    brand: "agents",
    format: "instagram-portrait",
    slides: 1,
    title: "An approval request",
    caption:
      "AI employees that work on their own, and ask before anything risky. Messaging a customer or using credentials waits for your yes, with the reason it asks.\n\nRantAI Agents is open source (GPL-3.0) and runs on your own servers, even air-gapped.\n\nagents.rantai.dev",
    source: "agents.rantai.dev hero and the trust and audit sections",
  },
  {
    id: "claw-install",
    brand: "claw",
    format: "instagram-story",
    slides: 1,
    title: "Three commands",
    caption:
      "RantAI Claw is running in three commands: install, talk to it, go live. Prebuilt for Linux, macOS and Windows.\n\nclaw.rantai.dev/docs/getting-started/install/",
    source: "claw.rantai.dev install section and hero",
  },
  {
    id: "llmops-adapters",
    brand: "llmops",
    format: "instagram-square",
    slides: 1,
    title: "One base model, many fine-tunes",
    caption:
      "One base model. Many fine-tunes.\n\nWith RantAI LLMOps, each fine-tune is a LoRA adapter. Adapters attach to a running vLLM or SGLang with no redeploy, and your apps pick one by name.\n\nllmops.rantai.dev",
    source: "llmops.rantai.dev serve section and FAQ",
  },
  {
    id: "rantai-family",
    brand: "rantai",
    format: "linkedin-post",
    slides: 1,
    title: "The company and its products",
    caption:
      "RantAI builds AI systems for real-world operations: agents, data platforms, and engineers for enterprise and government, built to run in production.\n\nFour products, one team: RantAI Agents, RantAI Claw, RantAI Lakehouse and RantAI LLMOps.\n\nrantai.dev",
    source: "rantai.dev hero and the product sites' own one-liners",
  },
  {
    id: "llmops-run",
    brand: "llmops",
    format: "youtube-thumbnail",
    slides: 1,
    title: "A video thumbnail",
    caption:
      "RantAI LLMOps: one run, from dataset to endpoint\n\nFine-tune, evaluate and serve open models on your own GPU server, from one console. Every fine-tune is scored next to its base model, so a lost skill shows up before you ship.\n\nllmops.rantai.dev",
    source: "llmops.rantai.dev hero and retention section",
  },
  {
    id: "lakehouse-depths",
    brand: "lakehouse",
    format: "linkedin-carousel",
    slides: 3,
    title: "Three depths, a carousel",
    caption:
      "Three depths, one lakehouse.\n\nBronze: kept as it came, in open Apache Iceberg tables.\nSilver: pipelines clean it, quality checks flag the rest.\nGold: ready for dashboards and the assistant, refreshed within the lag you set.\n\nRantAI Lakehouse is open source (AGPL-3.0). lakehouse.rantai.dev",
    source: "lakehouse.rantai.dev three depths and open source sections",
  },
  {
    id: "claw-always-on",
    brand: "claw",
    format: "x-post",
    slides: 1,
    title: "A late message",
    caption:
      "Your agent doesn't clock out. RantAI Claw is one small Rust binary on your laptop or server, and it speaks to Telegram, Discord, Slack, WhatsApp and Lark.\n\nclaw.rantai.dev",
    source: "claw.rantai.dev footer and hero",
  },
  {
    id: "rantai-fde",
    brand: "rantai",
    format: "instagram-square",
    slides: 1,
    title: "How we work",
    caption:
      "We build it with you.\n\nDefine the use case: pick one workflow worth changing.\nBuild in your environment: our engineers work inside your infrastructure.\nRun and improve: monitor, evaluate and retrain in production.\n\nRantAI Forward Deployed Engineering. rantai.dev",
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
