"use client"

import { useCallback, useEffect, useRef, useState } from "react"

/** Writes text to the clipboard. Falls back to a hidden textarea when the
 * Clipboard API is missing (plain-http previews are not a secure context). */
async function writeClipboard(text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }
  const area = document.createElement("textarea")
  area.value = text
  area.setAttribute("readonly", "")
  area.style.position = "fixed"
  area.style.opacity = "0"
  document.body.appendChild(area)
  area.select()
  const ok = document.execCommand("copy")
  area.remove()
  if (!ok) throw new Error("Copy failed")
}

/** Copy with a short "Copied" state per key. */
export function useCopy(duration = 1400) {
  const [copied, setCopied] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const copy = useCallback(
    async (key: string, text: string) => {
      if (timer.current) clearTimeout(timer.current)
      try {
        await writeClipboard(text)
        setFailed(null)
        setCopied(key)
      } catch {
        setCopied(null)
        setFailed(key)
      }
      timer.current = setTimeout(() => {
        setCopied(null)
        setFailed(null)
      }, duration)
    },
    [duration]
  )

  return { copied, failed, copy }
}
