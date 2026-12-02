# Analytics, step 1: traffic and tracked links

Owner decisions (2026-12-02):
- Build step 1 now. Steps 2–3 (Instagram/YouTube/Threads insights, LinkedIn/X) stay ideas (`~/mtharreq/notes/idea-brand-analytics.md`).
- Overview layout: mockup **direction A**, "chart first" (`~/mtharreq/mockups/brand-studio/analytics/a.html`). The Studio export piece follows `export.html`.
- Defaults the planner recommended and the owner did not change:
  - short links on rantai.dev;
  - one link per design per platform;
  - Analytics as its own sidebar section.

## Goal

The CMS shows where visitors to the five RantAI sites come from, and which Studio post brought them. It must not wake the Neon database on public traffic, because the free plan's compute ran out in November.

## How it works

```
Studio export ──► POST /api/admin/analytics/links ──► tracked_links (Neon)
caption: rantai.dev/s/k3vq
visitor taps ──► /s/k3vq ──(cached lookup)──► 302 to https://agents.rantai.dev/?utm_source=instagram&utm_medium=social&utm_campaign=k3vq
every page of the 5 sites ──► /a.js ──beacon──► POST /api/collect ──► Upstash Redis (today's counters)
daily cron /api/cron/analytics-rollup ──► Redis days before today ──► Neon daily tables ──► delete the Redis keys
CMS /admin/analytics ──► queries.ts ──► Neon daily tables + Redis for today
```

### 1. Tracked links (`/s/[code]`)

- **Table `tracked_links`:**
  - `code` text PK: 4–6 chars, lowercase base32 without lookalikes;
  - `design_id` uuid null, FK brand_designs on delete set null;
  - `platform` text (a `LinkPlatform`);
  - `target_url` text;
  - `created_at` timestamptz.
- **One link per (design, platform):** creating it again returns the existing link (unique index on design_id, platform where design_id is not null).
- **Route `src/app/s/[code]/route.ts`:** GET → 302 to `target_url` plus `utm_source=<platform>&utm_medium=social&utm_campaign=<code>`, keeping any query already on the target.
  - The lookup goes through `unstable_cache`, tagged `link:<code>`, revalidating once a day; links never change, so repeat taps don't touch Neon.
  - An unknown or malformed code goes to the site's not-found page without a DB read for malformed codes.
  - Exclude `s` from the proxy matcher so next-intl doesn't localise it.
- **Admin API `POST /api/admin/analytics/links`:** `{ designId, platform, targetUrl? }` → `TrackedLink`. Signed-in only; zod-validated.
  - `targetUrl` defaults to the design's brand site (`siteOf`), or `https://www.rantai.dev` for No brand. It must be https and on a RantAI host (the five `SITES` hosts), so it can't become an open redirect.
- **`GET /api/admin/analytics/links?designId=`:** lists the links of a design.

### 2. Collector

- **`public/a.js`:** under 1.5 KB, no cookies, no storage.
  - Included as `<script defer src="https://www.rantai.dev/a.js" data-site="agents"></script>`.
  - On load and on client navigations (wrap `history.pushState`/`replaceState`, and listen to `popstate`), it sends `navigator.sendBeacon(origin + "/api/collect", JSON)` with:
    - `s`: site id;
    - `p`: path without query or hash;
    - `r`: `document.referrer`, only on the first page of a load;
    - `u`: `utm_source`/`utm_campaign` from the URL, only on the first page.
  - On the first page of a load whose navigation type is `reload` or `back_forward`, it sends no `r` and no `u`, so the server counts an inner page, not a new visit.
  - It skips pages when `navigator.webdriver` is set, or on localhost and preview hosts.
- **`POST /api/collect` (edge or node, your call; keep it fast):**
  - **Reject without writing:**
    - an unknown site;
    - an `Origin` not matching that site's host (rantai.dev also accepts the apex);
    - bodies over 2 KB;
    - bot user agents.
  - CORS is limited to the five origins. It answers 204 always, so it never leaks anything.
  - **Classify the source:**
    - `utm_source` if it is a known platform;
    - otherwise by referrer host: instagram.com, l.instagram.com, linkedin.com, lnkd.in, t.co, x.com, twitter.com, threads.net, threads.com, youtube.com, youtu.be, then Google/Bing/DuckDuckGo/Yahoo/Yandex/Ecosia/Baidu as `search`;
    - an empty referrer is `direct`;
    - anything else, including the other RantAI sites, is `other`.
  - **Entry:** a pageview is an "entry" (a visit) when the referrer is empty or from another host.
  - **Visitor id:** `sha256(HMAC(JWT secret, "analytics:" + WIB day) + ip + user-agent + site)`. It is never stored raw; it goes only into HyperLogLogs, and the key changes daily.
  - **Abuse cap:** at most ~300 pageviews per visitor id per day (INCR + EXPIRE on a short key).
  - **Redis writes:** one pipeline per pageview, every key with a ~4-day TTL.
    - `HINCRBY a:<day>:pv <site>|<path>`
    - `PFADD a:<day>:u:<site> <vid>`
    - On entry pageviews also:
      - `HINCRBY a:<day>:in <site>|<source>|<campaign or ->|<path>`
      - `PFADD a:<day>:u:<site>|<source> <vid>`
      - `PFADD a:<day>:c:<campaign> <vid>` when there is a campaign.
  - Paths are capped at 200 chars, and a site's distinct paths per day at ~2,000 (`other` beyond that).
  - Budget: about 5–8 commands per pageview. The Upstash free plan's 500K commands a month fits roughly 60–80K pageviews.
- **Redis client:** `@upstash/redis` (MIT; REST, works on Vercel). Env comes from the Vercel Marketplace Upstash integration (`KV_REST_API_URL` / `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_*`; accept both).
  - Without env, the collector answers 204 and writes nothing.
  - Redis also holds the set `a:links` of every tracked code (`SADD` when a link is created). With Redis configured, `/s/<code>` asks `SISMEMBER` first, so scanned unknown codes never reach Neon.
  - Tests and previews use an in-memory fake that implements the few commands used.

### 3. Rollup (daily cron)

- **Schedule:** `vercel.json`, `"30 17 * * *"` (00:30 WIB). Hobby allows daily runs with about 1 h precision. It is protected by `CRON_SECRET`, like blob-gc.
- **Job:** for every WIB day before today that still has keys:
  - read the hashes and the PFCOUNTs, and upsert into Neon in one batched statement per table;
  - then delete that day's keys.
  - It must be safe to run twice (upsert, not add).
- **Neon tables:**
  - `analytics_pages(day date, site, path, pageviews)`, PK (day, site, path);
  - `analytics_entries(day, site, source, campaign text default '', path, visits)`, PK over all dimensions;
  - `analytics_visitors(day, site, source text default '*', visitors)`: unique visitors per site, and per site × source;
  - `analytics_campaign_visitors(day, campaign, visitors)`.
- Production tables are created by the planner with explicit `CREATE TABLE IF NOT EXISTS` SQL, with the owner's OK. Put the SQL in `plans/analytics.sql`. No `drizzle-kit push`.

### 4. Queries (`src/lib/analytics/queries.ts`, contract in `types.ts`)

- Return exactly the shapes in `types.ts`. Past days come from Neon; today (and any day not rolled up yet) from Redis, so the CMS is live.
- One round trip per table per page where possible.
- `ANALYTICS_FIXTURES=1` keeps returning `./fixtures` (QA previews).

### 5. CMS: Analytics section (direction A)

- **Sidebar:** a new section **Analytics** after Studio, with Overview (`/admin/analytics`), Posts (`/admin/analytics/posts`) and Sites (`/admin/analytics/sites`). The post detail is a drawer: `?post=<code>`, linkable.
- **Filter sentence:** "Visitors to [All sites] from [All sources] in [Last 30 days]", in the URL (`?site=&source=&range=`), using Studio's highlighted inline menus.
- **Overview:**
  - 4 stat tiles;
  - the stacked daily visitors-by-source chart, with hover tooltip, legend toggles and post dots under the axis;
  - "Posts that brought people" (the shared data table, plus the gallery view with live `Post` thumbnails rendered from the design);
  - Sites and Top pages;
  - the untracked-social line;
  - the designed empty state.
- **Charts:** hand-built SVG as in the mockup (no new chart dependency), following the dataviz palette in the mockup. Thousands separators per locale. Tabular nums in fixed-width slots.
- **Phone:** stacked, no horizontal scroll, tables fit the width.
- **Copy:** EN + ID messages (`analytics` namespace).

### 6. Studio export: tracked link row

- **Row** (per `export.html`): platform picker (defaults from the format), the short link, a "Tracked" badge and Copy (with "Copied").
- **Hint line:** one line, e.g. Instagram: "Put it in your bio or a story link".
- **Caption:** the link is added to the caption, and Copy caption includes it.
- **Creating the link:** on first copy, or when the panel opens for a saved design. An unsaved design saves first.
- **Errors:** the row shows a quiet retry, and export never blocks.

### 7. Snippet on the five sites

- **rantai.dev:** the `<Script>` goes in this PR (public layout only, never the CMS); CSP needs no change, as it is self.
- **The other four sites:** small PRs in their repos, after the owner OKs.
  - Agents (`src/app/landing`), Claw (`claw-site`), Lakehouse (`lakehouse/site`), LLMOps (`llmops-site`).
  - Add the script tag, plus `connect-src https://www.rantai.dev` and `script-src https://www.rantai.dev` where a CSP exists.
  - Those PRs stop at "open" (others merge them).

## Owner actions

1. **Upstash Redis:** in Vercel, open the team, then **Storage → Marketplace → Upstash Redis**. Choose the Free plan and connect it to `rantai-page` for Production and Preview. That adds the env vars, and nothing else needs to be set.
2. **Neon tables:** an OK to create the analytics tables in production (SQL in `plans/analytics.sql`).

## Work split

- **Data side (developer A):** owns
  - `src/lib/analytics/` except `fixtures.ts`;
  - `src/app/api/collect`, `src/app/s`, `src/app/api/cron/analytics-rollup`, `src/app/api/admin/analytics`;
  - `public/a.js`, the schema additions, `vercel.json`, `src/proxy.ts` matcher, `plans/analytics.sql`;
  - the rantai.dev `<Script>` include;
  - the tests.
- **CMS side (developer B):** owns
  - `src/lib/analytics/fixtures.ts`;
  - `src/app/(cms)/admin/analytics/`, `src/components/admin/analytics/`;
  - the nav config entry, the `analytics` messages, and the Studio export link row (calling the links API per this plan).
- **Shared:** both build against `types.ts` / `queries.ts` signatures. Change the contract only through the planner.

## Checks

- `tsc`; `eslint` on changed files; `vitest` on the relevant files. Never run the full suite or prettier.
- **Unit tests:**
  - source classification;
  - entry detection;
  - visitor id rotation;
  - key building and caps;
  - rollup idempotence (with the Redis fake + PGlite);
  - the open-redirect guard;
  - code generation;
  - query shapes.
- **QA preview:** stubbed copy with PGlite, a Redis fake, and `ANALYTICS_FIXTURES=1` for the pages. A second preview without fixtures runs the real collector → rollup → queries path on seeded beacons.
