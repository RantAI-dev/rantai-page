import type { ReactNode } from "react"

/** One section of the brand guide: title and one-line helper on the left,
 * actions on the right, content below. */
export function GuideSection({
  id,
  title,
  description,
  actions,
  children,
}: {
  id: string
  title: string
  description: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-lg font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  )
}

/** Small uppercase-free label used above groups inside a section. */
export function GroupLabel({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 text-sm font-medium">{children}</h3>
}

/** Card surface shared by the guide, matching the admin's Card. */
export const CARD = "rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10"
