# Brand Studio (with the blog cover maker merged in)

Status: approved 2026-12-01. P1 (wall, editing, All sizes, export), P2 (saved designs; table created in prod by the planner) and P3 (blog covers, Old covers, old generator removed) built. Branch `feat/brand-studio` (worktree `~/mtharreq/rantai-page-studio`, from `origin/main` d5ad567).

Direction chosen by the owner: mockup **C "Remix from the gallery"** plus mockup **B's "All sizes" check** before download (`~/mtharreq/mockups/brand-studio/`). The existing **Thumbnail** page (blog cover generator) moves into Studio and is redesigned.

---

## 1. Audit of the current Thumbnail generator

### What it does

| Feature | Where | Notes |
| --- | --- | --- |
| Canvas 1920×1080 (16:9), drawn with Canvas 2D | `components/admin/thumbnail/canvas-helpers.ts`, `constants.ts` | Draws the background colour, then a decoration, then one centred icon, then grain on top |
| Background colour: 8 presets (Ocean Blue, Terracotta, Forest, Lavender, Slate, Teal, Burgundy, Charcoal) + any hex | `constants.ts`, `color-picker.tsx` | Not brand colours |
| 12 built-in decorations (circles, hexagons, grid, waves…) drawn in code | `decorations.ts`, `decoration-picker.tsx` | Generic geometry, not the brand patterns |
| Custom decoration upload (image, size 40–500 %, opacity) | `use-thumbnail.ts` | Saved to Blob `assets/` |
| Centre "asset": 20 white generic shapes (circle, star, heart, lightning…) or an uploaded image, sized 10–500 % | `default-assets.ts`, `icon-picker.tsx` | Generic, not the brand |
| Grain/noise on/off + intensity (random per pixel) | `noise-control.tsx`, `applyGrain` | Makes PNGs huge (about 3 MB), so WebP is used |
| Grid overlay showing the asset zone | `canvas-grid.tsx` | |
| "Copy to prompt": writes a ChatGPT/Claude/Gemini prompt for a white outline icon or a decoration pattern, then opens the provider | `copy-to-prompt.tsx` | |
| **No title or text on the cover** | none | The cover never carries the post title |
| Download WebP / PNG | `use-thumbnail.ts` | |
| Save a design (name + recipe + preview URL), library with grid/list, search, duplicate, delete, "Use for blog" | `library.tsx`, `editor.tsx`, `app/(cms)/admin/thumbnail/*`, `api/admin/thumbnail-designs/*` | Table `thumbnail_designs` (id, name, preview_url, design jsonb `ThumbnailDesignConfig` v1, timestamps), validated by hand in `lib/thumbnail-design.ts` |

### What depends on it

- **Blog form** (`components/admin/blog-form.tsx:168`): `<ImageUpload kind="thumbnail" folder="thumbnails" showGenerator>`. While no thumbnail is set, the empty state has "Create with generator". It opens `ThumbnailGeneratorDialog`, which uploads a WebP to Blob `thumbnails/` and sets the URL into the form state, which is saved to `blog_posts.thumbnail` when the post is saved. Once a thumbnail exists, the generator can't be reopened: the only options are remove and upload.
- **New post with a prefilled cover**: the library's "Use for blog" links to `/admin/blog/new?thumbnail=<previewUrl>`, and `blog/new/page.tsx` passes it as `initialThumbnail`.
- **Dashboard** (`admin/page.tsx`): counts of designs without a preview, and "recent thumbnails" linking to `/admin/thumbnail/<id>`.
- **Navigation**: `nav-config.ts` (Content → Thumbnail, two secondary titles), ⌘K "New thumbnail" (`command-palette.tsx:124`), `admin.json` → `nav.thumbnail`, `titles.*Thumbnail`, and the whole `thumbnail` block (about 80 keys, EN and ID).
- **Blob GC** (`lib/blob-gc.ts`): keeps `thumbnail_designs.preview_url`, `design.assetUrl` and `design.customDecoUrl`.
- **Public site**: `blog_posts.thumbnail` is shown at 16:9 on the article (`blog-post-view.tsx:138`), 16:10 on cards, 4:3 at 112 px in the phone rows (`post-cards.tsx:250`), 16:10 in the hero visual, and as the article's OG/Twitter image (`blog/[slug]/page.tsx:30`). The OG tags claim `1200×630` while the file is a 1920×1080 **WebP**, and some link-preview scrapers don't read WebP well.
- Book covers and team photos use `ImageUpload` without the generator. They are not affected.

### Keep, change or drop

| Current feature | Decision | Why |
| --- | --- | --- |
| Making a blog cover inside the post form | **Keep**: Studio opens over the form | It's the main job |
| Cover size 1920×1080 | **Keep** as Studio format `blog-cover` | The article shows it at 16:9 exactly. Existing covers keep the same size |
| Colour presets / any hex | **Replace** with the brand's 5 backgrounds (light, pale, grey, accent, dark) | Brand rule: one brand's colours per image |
| 12 generic decorations, custom decoration upload | **Replace** with the brand patterns (`lib/brand/patterns.ts`) | Off-brand |
| 20 generic centre shapes | **Drop.** The brand's logo tile or a product visual takes their place | Off-brand ("no stock illustration") |
| Upload your own image | **Keep** as the template's image slot (screenshot of the real product) | DESIGN.md: show the real product |
| Grain/noise | **Drop** | Not in the brand system, and it makes 3 MB files |
| Copy to prompt (AI icons and patterns) | **Drop** | Produces off-brand generic art, the "AI slop" DESIGN.md rules out |
| Grid overlay | **Replace** with the safe-area overlay and live checks | |
| WebP/PNG download | **Replace** with Export PNG (+ ZIP for all sizes) | |
| Library (grid/list, search, duplicate, delete, use for blog) | **Merge** into "Your designs" | |
| Title on the cover | **New** (there was none) | Cards and link previews show the cover without the page around it |

Prod row count of `thumbnail_designs` is unknown (not queried).

---

## 2. Information architecture

**Route**: `/admin/studio` (two tabs: **Start from a post** = the wall, **Your designs**), `/admin/studio/[id]` (a design opened in focus mode; refresh and links keep you in the editor; Back or Esc returns to the list). Focus mode syncs the URL with `history.pushState`, so the browser's Back button closes it.

**Main menu after the change** (default, see question 1):

```
Dashboard
Content        → Blog · Tags · Books              (Thumbnail removed)
Team
Brand          → Studio · Overview · Logos · Colours · Typography · Patterns · Social posts · Videos · Voice · Shape and status
```

- Studio is the first item in the Brand section, as in the mockup. Its brand switcher is shared with the guide.
- **Brand switcher fix**: on the wall, the switcher and the brand chips are the same state (cookie `brand-guide-brand`). In focus mode, the page publishes the design's brand to `guideBrandStore`, so the switcher always shows the brand being edited. Picking another brand there rebrands the design, the same action as the toolbar's brand menu: words the user typed are kept, defaults are swapped.
- ⌘K: "New thumbnail" becomes **New design** (`/admin/studio`) and **New blog cover** (`/admin/studio?format=blog-cover`).
- Dashboard: the thumbnail card becomes "Studio designs" (count + recent, links to `/admin/studio/<id>`).

**Blog covers inside Studio**
- New format `blog-cover`, 1920×1080, in `lib/brand/studio/formats.ts`. It is not added to `SOCIAL_FORMATS`: tokens.ts changes need owner approval and regenerated guide assets.
- Its safe area keeps text inside the 16:10 card crop (x 96–1824) and the 1.91:1 link-preview crop (y 38–1042), plus the normal margin. Proposed safe area: top/bottom 96, left/right 176.
- The **"All sizes" check for a cover** shows the cover the way the site shows it: Article 16:9, Card 16:10, Phone row 4:3, Link preview 1.91:1. Each crop gets an OK or warning badge. This is B's check applied to the cover.
- The size filter on the wall gets a "Blog cover" chip.

**Flow from the blog editor**
- The `ImageUpload` empty state: "Create with generator" becomes **Design a cover**. When a cover exists, its preview gets **Edit cover** next to remove, so a cover can now be reopened.
- It opens Studio's focus mode as a full-screen overlay over the blog form, so unsaved post edits are not lost.
  - Prefill: format `blog-cover`, headline = post title, eyebrow = tag, brand = RantAI. A tag that names a product picks that product's brand.
  - The wall opens filtered to blog-cover templates.
- **Use as cover** does three things:
  1. Exports the PNG at 1920×1080. If it's over 1.9 MB, it falls back to JPEG 0.9.
  2. Uploads it to Blob `thumbnails/` through `/api/admin/upload`.
  3. Writes the URL into the form's `thumbnail`. It also saves the design with `export_url = <that url>`.
- **Edit cover** finds the design by `export_url`. If no design matches (old covers), the overlay starts a new one.
- Blog post OG/Twitter tags get the real size (1920×1080) instead of the wrong 1200×630. This is a small change to a public page.

**`/admin/thumbnail` after the merge**: redirects in `next.config.ts` (temporary, not permanent).
- `/admin/thumbnail` and `/admin/thumbnail/new` → `/admin/studio?format=blog-cover`
- `/admin/thumbnail/:id` → `/admin/studio?tab=mine`

After that, delete the old components, `lib/thumbnail-design.ts` writers and the `admin.thumbnail` messages. Keep read-only access to legacy rows (see §3).

---

## 3. Data

**How schema reaches Neon**: there are no migration files. The repo uses `drizzle-kit push` (`npm run db:push`, `drizzle.config.ts` reads `DATABASE_URL` from `.env.local`). The Vercel build is only `next build`, so nothing migrates on deploy.
- The new table must be pushed to prod **before** the code that reads it is merged. That needs the owner's go-ahead and someone with the prod URL.
- The change is additive: one new table.
- Note: the earlier QA stub says the Neon DB was over quota. If that's still true, P2 can't reach prod until it's fixed.

**Table** (`src/lib/db/schema.ts`):

```ts
export const brandDesigns = pgTable("brand_designs", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  brand: text("brand").notNull(),                 // BrandId
  format: text("format").notNull(),               // studio format id
  templateId: text("template_id").notNull(),
  templateVersion: integer("template_version").notNull().default(1),
  slots: jsonb("slots").$type<StudioSlots>().notNull(),     // zod per template
  style: jsonb("style").$type<StudioStyle>().notNull(),     // bg, pattern, logo, subStrong, visual
  caption: jsonb("caption").$type<{ en: string; id: string }>().notNull(),
  exportUrl: text("export_url"),                  // last uploaded export (blog cover)
  owner: text("owner").notNull(),                 // session email
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})
```

Two fields from the mockup note are left out:
- `status`: nothing in C or B uses it.
- `thumbnail_url`: lists and galleries render the live template at small size (container units make it exact). That keeps it always true to the current template, with no extra Blob writes. It can be added later if lists get slow.

**Validation**: `lib/brand/studio/schema.ts` builds one zod schema per template (slots) plus a shared style schema. The style schema requires the pattern to belong to the brand, the format to be allowed for the template, and image URLs to be on our Blob host or same-origin. The API reuses `normalize…` in the style of `lib/admin-input`. Old `templateVersion`s go through a per-template `migrate(slots, from)`.

**API** (all behind `getSession()` like the others):
- `GET /api/admin/studio/designs` (list)
- `POST /api/admin/studio/designs` (create)
- `GET/PATCH/DELETE /api/admin/studio/designs/[id]`. PATCH takes the client's `updatedAt` and returns 409 when stale, for two open tabs.
- `POST /api/admin/studio/designs/[id]/duplicate`
- Pages read through Drizzle directly, like the other admin pages.

**Uploads**: product screenshots in the image slot.
- Add the folder `brand/uploads` to `UPLOAD_FOLDERS`, so they land at Blob `brand/uploads/<ts>-<name>`.
- The client downscales the image to at most 2160 px and encodes WebP before upload. This keeps it under the 2 MB limit.
- **Blob GC must learn the new table**: `collectReferencedUrls` adds the image URLs in `slots` and `export_url`. Otherwise the nightly cron deletes design images after 24 h.

**Legacy `thumbnail_designs`**: no conversion. Colours, decorations and shapes have no brand equivalent.
- Keep the table and show its rows read-only in Your designs as **Old covers**: the preview image, plus Use for a post, Download and Delete.
- Remove the create, update and duplicate routes. Keep GET and DELETE.
- Keep the GC references until the table is dropped. Dropping it later is a separate, owner-approved step.

---

## 4. Templates (stage 1)

- `src/lib/brand/templates.ts` holds typed data next to `examples.ts`: id, message key, brands, formats, line limits, the slot schema, and default copy per brand with a `source` like examples.ts.
- The React component for each template is in `src/components/brand/posts/templates/`.
- The shared drawing pieces move out of `app/(cms)/admin/brand/_components/example-posts.tsx` into `src/components/brand/posts/`: `units`, `Box`, `Signature`, `MacWindow`, `ChromeWindow`, terminal colouring and pattern background. The guide's example posts import them back, so nothing in the guide changes visually.
- Templates use **inline styles only, with no Tailwind classes**, because the export serialises the DOM without the page's stylesheets. A test checks that the static markup has no `class=`.
- Lengths come from a `u()` passed in context: container units on screen, px in the export.

| Template | Brands | Formats | Slots |
| --- | --- | --- | --- |
| Product + headline | all 5 | every social format | eyebrow?, headline, sub?, url, visual (built-in product mock / uploaded screenshot / none) |
| Terminal | Claw | Story, 1:1, 4:5 | headline, sub?, commands (≤4 lines), url, note? |
| Carousel (3 slides) | Lakehouse, RantAI | LinkedIn carousel, IG 4:5, IG 1:1 | eyebrow?, slides[3]{kicker, headline, sub} |
| Announcement | all 5 | every social format | eyebrow?, headline, sub?, url |
| Pattern + headline | all 5 | every social format | headline, sub? |
| **Cover: headline** | all 5 | blog-cover | eyebrow? (tag), headline (post title) |
| **Cover: product** | all 5 | blog-cover | headline, visual |
| **Cover: mark** (closest to the old generator) | all 5 | blog-cover | none: brand pattern + logo tile |

- **Style**: background (light, pale, grey, accent, dark of the brand), pattern (the brand's own, or none), logo top/bottom/auto (auto = the format's `logoCorner`), and "darker sub line" (the contrast fix).
- **Type sizes**: `POST_TYPE` per size, plus `1920x1080: { headline: 120, body: 38, small: 30 }` for covers.
- **Defaults**: the mockup's `DEFAULTS`, every line taken from the product sites as cited in examples.ts. The wall's EN/ID captions reuse `brand.json` → `examples.<id>.caption`. Blog-cover defaults are placeholders ("Your post title") until prefilled from the post.
- **Tests**:
  - every default passes its zod schema;
  - no banned words (`BANNED_COPY`);
  - every pattern belongs to its brand;
  - every template lists valid formats;
  - every brand has at least 3 templates.

---

## 5. Export

The export runs in the browser with no library (about 120 lines, as in the mockup's `toBlob`):
1. Render the template into an offscreen host at real px with `createRoot` + `flushSync`, then run the visual fit.
2. Serialise it with `XMLSerializer`.
3. Wrap it in `<svg><foreignObject>` with a `<style>` that holds `@font-face` for Geist and Geist Mono as base64 woff2.
4. Load it as an `Image`, draw it to a canvas **twice** (Safari paints foreignObject late), then `toBlob("image/png")`.
5. Several files (all sizes, carousel slides) go into a **stored ZIP**: about 60 lines, CRC32, no compression, because PNG is already compressed.

**Making every pixel same-origin or a data URL** (images outside a data URL do not load inside an SVG image, and CSP is `connect-src 'self'`):
- **Fonts**: copy the variable `Geist-wght.woff2` and `GeistMono-wght.woff2` (OFL, about 70 KB each, already in `scripts/brand-video/assets/fonts/`) to `public/brand/fonts/`. Fetch them same-origin and convert to base64 once per session. `next/font`'s hashed files are not used.
- **Logos**: fetch from `/brand/logos/*` (same origin). SVGs become `data:image/svg+xml`, and the RantAI PNG becomes base64.
- **Patterns**: `patternTileSvg()` already returns SVG strings, so they go straight to data URIs with no fetch.
- **Uploaded images**: just after an upload, the in-memory file's data URL is used. On a later load from Blob, there are two options:
  - (a) Draw an `<img crossOrigin="anonymous">` to a canvas and read `toDataURL`. Blob already answers `Access-Control-Allow-Origin: *` (checked), and `img-src https:` allows it.
  - (b) Add the Blob host to `connect-src` (it is already hard-coded in `media-src`).
  - **Proposal: (a)**. It needs no CSP change.
- CSP only applies to production builds (dev has none), so every preview is `next build && next start`.

**Phone and iOS Safari**:
- On iOS the `download` attribute opens a preview. The export uses `navigator.share({ files })` when `navigator.canShare` allows it, which gives "Save Image" to Photos. It falls back to a download.
- On phones, "All sizes" shares the PNGs one by one instead of a ZIP. A ZIP would land in Files, which is useless for posting.
- Risks:
  - foreignObject drawn before its fonts or images are decoded (handled by the double draw plus `img.decode()` and `document.fonts.ready`);
  - `text-wrap: balance` needs Safari 17.5+ (it falls back to normal wrapping, and the line checks still warn);
  - container units inside foreignObject (avoided: px mode in the export).
- Testing:
  - Playwright WebKit on the VM for an automated "export → PNG decodes, size right, not blank" check (if WebKit is installed; otherwise Chromium only);
  - the owner's iPhone 13 Safari through the tunnel in **P1**, before anything else is built on it.
  - Plan B if iOS fails: the same pipeline with the visual fit removed. There's no server rendering: satori lacks the CSS these templates need.

---

## 6. UI (mockup C + B's All sizes)

**Studio page**
- **Header** (one row, 32 px controls, DESIGN.md): "Studio" title, the tab switch (Start from a post · Your designs + count), then on the right: icon-only search (expands to about 280 px, "/" focuses it), table/gallery toggle (Your designs only, remembered), ⋯, and **New design** (primary, rightmost).
- **Wall**: masonry of live posts (4 columns desktop, 2 on phone), filter chips for brand and size (incl. Blog cover).
  - Hover lifts the card with a soft wide shadow (a lighter border in dark mode) and shows a **Remix** button.
  - Clicking a card flies it into focus mode (FLIP, 260 ms, off under reduced motion).
  - Empty filter result: one line plus "Show all sizes".
- **Your designs**: the existing advanced data table (`components/data-table`) with columns Name (live mini preview + name), Brand (logo + full name), Format (label · W×H), Template, Updated, Owner, ⋯ (Open, Duplicate, Rename, Download PNG, Delete with confirm). The gallery view uses the same live previews. Old covers appear as read-only rows.

**Focus mode** (C)
- **Top row**: back arrow (Esc does the same); the design name edited in place (placeholder only, sr-only label); one status line: "Not saved yet · edits save it" → "Saving…" → "Saved". The hint "Click any text to change it" shows until the first edit.
- **Stage**: the post at the largest size that fits, centred in the **content area** (not the window). Text is edited in place (`contentEditable` per slot; Enter commits, Shift+Enter for a new line only where the slot allows it).
- **Warnings** sit beside the post (desktop), one line each, with a one-click fix where one exists ("Darker text", "Shorten") and the offending slot outlined on the post. The checks:
  - lines over the limit;
  - text in an app's zone or past the safe margin;
  - visual shrunk under 55 %;
  - contrast under 4.5:1;
  - banned voice words.
- **Floating toolbar**, centred on the content area: brand, format, slides 1·2·3, 5 background swatches, pattern (popover with previews), visual (Product mock / recent uploads / Upload / None, as previews), logo top/bottom, add text (eyebrow, sub line), and **Export** (primary, rightmost). Icon-only buttons get tooltips with their shortcut. Toggles follow the "never solid blue" rule.
- **Export popover**:
  - "This size · PNG" [Download];
  - "All sizes · N formats · ZIP" [Check] [Download]. **Check** switches the stage to **B's All sizes view**: every allowed format drawn side by side with OK or ⚠ n badges. Clicking one opens that size; Download ZIP is at the top;
  - the caption, EN · ID, editable, with Copy (the caption becomes "Copied").
- **Blog cover overlay**: the same focus mode with **Use as cover** as the primary button and Export in ⋯.

**States**
- Loading: one skeleton per page, shaped like the wall or table (`studio/loading.tsx`), not the generic list skeleton.
- Saving: status line only, no toast except the first "Saved to Your designs".
- Error: save failure → status "Couldn't save · Retry" (button) and a toast. Export failure → the toast says which size failed and Retry. Upload over the limit or of the wrong type → inline message in the visual popover.
- Fresh remix, never edited: leaving creates no row.

**Phone (<1024 px for layout, mockup at 760)**
- Wall: 2 columns. The brand chips become one dropdown; the size chips hide behind a "Size" sheet.
- Focus mode: full-screen with a bottom bar (Format · Style · Caption · Export) and bottom sheets. No sidebar, no side warnings: warnings show as a list under the post.
- No horizontal scroll. Targets ≥40 px.

**Text**: new admin namespace `studio` (`src/messages/{en,id}/studio.json`, added to `ADMIN_NAMESPACES`). Indonesian is rewritten for Indonesian readers, not translated word for word. Post content stays English, and captions come in EN and ID.

**Keyboard**: Esc (close / leave text), Enter (commit), ⌘Z / ⌘⇧Z (undo/redo, in P4), "/" (search), ⌘S (save now). Arrow keys move through wall cards (roving tabindex) and Enter remixes.

---

## 7. Phases

Each phase ends with:
- a preview on the QA server and the owner's QA (desktop + iPhone);
- quick checks: `npx tsc --noEmit`; `npx eslint <changed files>`; `npx vitest run <relevant test files>` (never the full suite, no prettier);
- a production build in the scratch copy (memory-capped, `flock`, as in `brand-check/tools/rebuild.sh`).

| Phase | What the owner sees | Tests |
| --- | --- | --- |
| **P1: wall, focus edit, export** | `/admin/studio` in the menu; the wall of the 5 social templates × brands; remix → focus mode with inline editing, toolbar, checks + fixes, All sizes check, Export PNG / ZIP / carousel, caption copy, phone layout with share sheet. Uploaded images stay in memory (no Blob yet); designs are not saved yet ("Your designs" hidden). Shared post pieces extracted; the guide looks the same | templates registry, checks (pure functions on measured rects), zip (CRC vector + structure), nav-config |
| **P2: designs saved** | autosave, Your designs (table + gallery, search, duplicate, rename, delete), `/admin/studio/[id]` links, uploads to Blob `brand/uploads/`, GC references | schema/normalize tests, blob-gc URL collection helper, admin-messages parity |
| **P3: blog cover merge** | blog-cover format + 3 cover templates + "where it shows" check; Design a cover / Edit cover in the blog form; `/admin/thumbnail` redirects; Content menu without Thumbnail; ⌘K + dashboard updated; Old covers read-only; old generator code, routes and messages removed; OG size fixed | cover crops, input of `export_url`, nav + palette, redirects (config test) |
| **P4: polish** | undo/redo, shortcuts, the fly-in animation, "Remix in Studio" on each example in the guide's Social posts page, empty/error/dark-mode pass, Studio in the guide's Markdown/`SKILL.md` | docs test |

After the owner likes P4, the technical pass: lint across the project, CI, an a11y check and the PR description. The PR is opened as a draft after P1 and marked ready after P4's QA. Prod `db:push` happens with the owner's go-ahead before merge.

**Previews**: a throwaway copy at `scratchpad/studio-check/app` on port **3446**, rsynced from the worktree without `.env*`, with dummy env values and these stubs (never committed):
- the auth proxy lets the QA session in (as in brand-check);
- `lib/db/index.ts` uses **PGlite** (in-process Postgres stored in the scratch folder, schema created from Drizzle), so saving and listing designs works without touching Neon;
- `/api/admin/upload` writes to `public/qa-uploads/` (same-origin).

The link is shared through the tunnel for the iPhone. Old build folders are deleted after use.

---

## 8. Questions for the owner

1. **Where Studio sits in the menu.** First item of the Brand section, as in the mockup (default), or its own row in the main menu next to Content, since blog writers will use it too?
2. **Post title on blog covers?** The article page already shows the title right above the cover, but cards and link previews show the cover alone. Default: the "Cover: headline" template (with title) is selected first, and "Cover: mark" (no text) is one click away.
3. **Old thumbnail designs.** Keep them visible read-only as "Old covers" (default), or hide them and drop the table later?
4. **Prod database.** P2 needs one new table pushed to Neon prod (`npm run db:push`) before merge. Is that OK, and who runs it? Also: is the Neon quota problem from the last QA solved?
