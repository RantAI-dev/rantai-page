"use client"

import { useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { toast } from "sonner"

import { Toaster } from "@/components/ui/sonner"

/*
 * Studio's own toasts: top centre, just under the navbar, so they never sit
 * over the editor's floating toolbar (Export lives at its right end) or the
 * phone's bottom bar. The rest of the CMS keeps its toasts where they are.
 */

const STUDIO_TOASTER = "studio"
const noop = () => () => {}

export const studioToast = {
  success: (message: string) => toast.success(message, { toasterId: STUDIO_TOASTER }),
  error: (message: string) => toast.error(message, { toasterId: STUDIO_TOASTER }),
}

/** Mounted on <body>: inside the Studio frame (which clips and positions its children) it would be cut off under the navbar. */
export function StudioToaster() {
  const client = useSyncExternalStore(
    noop,
    () => true,
    () => false
  )
  return client ? createPortal(<Toaster id={STUDIO_TOASTER} position="top-center" offset={{ top: 60 }} mobileOffset={{ top: 60 }} />, document.body) : null
}
