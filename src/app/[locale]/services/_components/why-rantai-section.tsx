"use client"

import { useEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { useTranslations } from "next-intl"

import { Eyebrow } from "@/components/shared/eyebrow"
import { SplitReveal } from "@/components/shared/split-reveal"
import { cn } from "@/lib/utils"
import { whyRantAI } from "../data"
import { whyRantAIVisuals } from "./why-rantai-visuals"

const ease = [0.22, 1, 0.36, 1] as const

// Tile sizes for the bento: two wide tiles, four regular ones. Four columns
// only from 1360px: narrower, a regular tile is too small for its scene
// (labels wrapped and the lifecycle steps ran into each other), so laptops
// get two columns with the wide tiles across the row.
const spans = ["sm:col-span-2", "", "", "", "", "sm:col-span-2"]

/**
 * Why RantAI as a bento: every point shows its own small piece of product
 * at once, with just its title. No tabs to click through.
 */
export function WhyRantAISection({ eyebrow }: Readonly<{ eyebrow?: string }>) {
  const t = useTranslations("services.why")
  // Read here, not passed in: the items hold icon components, which can't
  // cross from the server page to this client component as props.
  const items = whyRantAI
  const reduce = useReducedMotion()
  const [hover, setHover] = useState<number | null>(null)
  // Touch screens have no hover: the tile in the middle of the screen plays
  // instead, so the scenes run as you scroll past them.
  const [centred, setCentred] = useState<number | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const list = listRef.current
    if (!list || !window.matchMedia("(hover: none)").matches) return
    const tiles = [...list.children] as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = tiles.indexOf(e.target as HTMLElement)
          if (e.isIntersecting) setCentred(i)
          else setCentred((c) => (c === i ? null : c))
        }
      },
      // A band across the middle of the screen
      { rootMargin: "-40% 0px -40% 0px" }
    )
    tiles.forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [])
  const playing = hover ?? centred
  return (
    <section
      id="why-rantai"
      aria-labelledby="why-heading"
      className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-10 sm:pb-24 lg:px-14 lg:pb-32"
    >
      <Eyebrow className="text-muted-foreground">
        {eyebrow ?? t("eyebrow")}
      </Eyebrow>
      <SplitReveal
        id="why-heading"
        text={t("title")}
        className="mt-5 text-[clamp(2.25rem,5vw,4.5rem)] leading-[1] font-medium tracking-[-0.045em] text-neutral-950"
      />

      {/* grid-cols-1 + min-w-0: tiles may shrink below their content, so the
          endless model marquee (w-max) can't widen the column (on phones it
          made the whole page 1,650px wide). */}
      <ul
        ref={listRef}
        className="mt-10 grid grid-cols-1 gap-3 sm:mt-14 sm:grid-cols-2 min-[85rem]:grid-cols-4"
      >
        {items.map((item, i) => {
          const Visual = whyRantAIVisuals[i]
          const tone = /#[0-9a-f]{6}/i.exec(item.iconBg)?.[0] ?? "#517fbb"
          return (
            <motion.li
              key={item.id}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, ease, delay: (i % 3) * 0.08 }}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              className={cn(
                "flex min-w-0 flex-col rounded-2xl bg-neutral-100 p-3",
                spans[i]
              )}
            >
              <div
                aria-hidden="true"
                className="flex h-[260px] items-center justify-center overflow-hidden rounded-xl p-4 sm:p-5"
                style={{
                  backgroundColor: `${tone}10`,
                  backgroundImage: `radial-gradient(${tone}2e 1.1px, transparent 1.3px)`,
                  backgroundSize: "16px 16px",
                }}
              >
                {Visual && <Visual hover={playing === i} />}
              </div>
              <div className="flex items-center gap-3 px-3 pt-4 pb-2">
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-lg text-white"
                  style={{ background: tone }}
                >
                  <item.icon className="size-3.5" />
                </span>
                <h3 className="text-[17px] font-medium tracking-[-0.015em] text-neutral-950">
                  {t(`items.${item.id}.title`)}
                </h3>
              </div>
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}
