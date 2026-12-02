import { Poppins } from "next/font/google"

/**
 * Poppins, the font of RantAI Agents and RantAI LLMOps, for their coded
 * scenes. One instance, so the two scenes share the same files.
 */
export const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
})
