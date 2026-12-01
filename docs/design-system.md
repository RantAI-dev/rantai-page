# Design system

RantAI (the company) and its four products (RantAI Agents, RantAI Claw, RantAI Lakehouse, RantAI LLMOps) share one design system. Its single source is `src/lib/brand/`, and the brand guide at `/admin/brand` is drawn from it.

| File | What it holds |
| --- | --- |
| `src/lib/brand/tokens.ts` | Brands (accent, pale, ink, eight greys, logos and downloads), core colours, buttons, status colours, radius, typography, logo rules, social formats with safe areas, post type sizes, contrast helpers |
| `src/lib/brand/patterns.ts` | Background patterns per brand, as SVG tiles and 2048 px posters |
| `src/lib/brand/design-tokens.ts` | The tokens in W3C Design Tokens (DTCG) format, also served at `/admin/brand/tokens.json` |
| `src/lib/brand/docs.ts` | The guide as Markdown, `llms.txt`, `llms-full.txt` and `SKILL.md` |
| `src/messages/<locale>/brand.json` | All guide text, English and Indonesian |

```ts
import { BRANDS, BUTTON, RADIUS, STATUS, TYPOGRAPHY, getBrand } from "@/lib/brand/tokens"

const lakehouse = getBrand("lakehouse")
lakehouse.accent // "#0B3F6B"
```

## Core rules

- Each product has one accent; one post or screen uses one brand's colours only. Primary buttons are navy `#050A30` with white text, pill shaped, in every product.
- Logos are the official files, never redrawn or recoloured. On colour, the full-colour logo sits in a square white tile. Pure white or pure black versions are only for video watermarks, logos over photos, one-colour print and dark app interfaces (the CMS sidebar in dark mode).
- Geist for everything; Geist Mono only for code and terminals. Medium headings, Regular text.
- Corner radius: input 8, window 10, card 16, panel 24, buttons pill. Status colours only for status.
- Copy: plain, true and short. No invented customers, metrics, prices or quotes. Full product names.

Change values only with the owner's approval, then run `scripts/generate-brand-assets.ts` (see its header) and `npx vitest run __tests__/lib/brand`.

For AI tools, signed in to the admin: `/admin/brand/llms.txt`, `/admin/brand/llms-full.txt`, `/admin/brand/tokens.json`, `/admin/brand/SKILL.md`, and `/admin/brand/<page>.md` for each page.
