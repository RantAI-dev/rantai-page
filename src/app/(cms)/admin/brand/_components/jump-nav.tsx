/** Links to the guide's sections. Not sticky: the admin's <main> clips
 * overflow, so sticky children would not stay in view. */
export function JumpNav({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="Brand guide sections">
      <ul className="flex flex-wrap gap-1">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="inline-flex h-8 items-center rounded-full bg-muted/60 px-3 text-sm text-muted-foreground outline-none transition-[background-color,color] duration-200 ease-out hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
