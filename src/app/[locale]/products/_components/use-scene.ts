"use client"

import {
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type RefObject,
} from "react"
import { useInView } from "motion/react"

// Shared by the coded product scenes in the products bento.

const REDUCE = "(prefers-reduced-motion: reduce)"

function subscribeReduce(onChange: () => void) {
  const query = window.matchMedia(REDUCE)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const reduceNow = () => window.matchMedia(REDUCE).matches

/**
 * Whether a scene plays: only while it is on screen and motion is allowed.
 * With reduced motion the scene shows its finished state instead. The
 * server snapshot is "motion allowed", so hydration always matches.
 */
export function useScenePlayback(ref: RefObject<Element | null>) {
  const reduce = useSyncExternalStore(subscribeReduce, reduceNow, () => false)
  const inView = useInView(ref, { amount: 0.3 })
  return { reduce, playing: inView && !reduce }
}

/**
 * Keeps the newest line in view, like a chat or a terminal: the content
 * starts at the top and, once it is taller than its viewport, glides up so
 * its end stays visible. Set `instant.current = true` right before a change
 * that must not glide (dropping old lines above the fold). The viewport
 * gets data-scrolled while content is hidden above it, for an edge fade.
 */
export function useFollowLatest<
  V extends HTMLElement = HTMLDivElement,
  C extends HTMLElement = HTMLDivElement,
>() {
  const viewport = useRef<V>(null)
  const content = useRef<C>(null)
  const instant = useRef(true)
  useLayoutEffect(() => {
    const apply = () => {
      const v = viewport.current
      const c = content.current
      if (!v || !c) return
      const y = Math.min(0, v.clientHeight - c.offsetHeight)
      if (instant.current) {
        c.style.transition = "none"
        c.style.transform = `translateY(${y}px)`
        void c.offsetHeight // commit the jump before the transition returns
        c.style.transition = ""
        instant.current = false
      } else c.style.transform = `translateY(${y}px)`
      v.dataset.scrolled = String(y < 0)
    }
    apply()
    const observer = new ResizeObserver(apply)
    if (viewport.current) observer.observe(viewport.current)
    if (content.current) observer.observe(content.current)
    return () => observer.disconnect()
  }, [])
  return { viewport, content, instant }
}
