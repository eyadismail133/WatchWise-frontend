# WatchWise frontend

React application for movie/TV discovery, watchlists, favorites, AI recommendations,
taste profiles, social profiles, follows, comments, and feeds.

- Repository: [WatchWise-frontend](https://github.com/eyadismail133/WatchWise-frontend).
- API: [WatchWise-backend](https://github.com/eyadismail133/WatchWise-backend).
- Contributor rules: [AGENTS.md](AGENTS.md), [instructions.md](instructions.md).

## Stack and layout

React 19, TypeScript, Vite 7, React Router 7, Tailwind CSS 3, Radix UI,
Motion (`motion/react`, formerly Framer Motion), TanStack React Query, tRPC 11,
Better Auth, cmdk, and Vitest.

| Path | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/App.tsx` | Providers and routes |
| `src/pages/`, `src/components/` | Screens and domain components |
| `src/components/ui/` | UI primitives, variants, and contexts |
| `src/providers/` | tRPC/React Query, SuperJSON, cookie credentials |
| `src/contracts/` | Generated API declaration and compile-time checks |
| `src/lib/`, `src/hooks/` | API URL, auth, uploads, hooks |
| `lib/utils.ts` | Class-name utility outside `src/` |
| `src/index.css`, `tailwind.config.js` | Theme tokens and styling |
| `src/lib/motion.ts` | Shared motion tokens (easings, springs, variants, page transition) |
| `src/components/motion/` | Reveal, SegmentedControl (`layoutId` pill), ScrollProgress, AnimatedNumber |
| `src/components/title/` | Detail-page sections: SectionNav scroll-spy, WatchProviders, ReviewCard, SeasonGuide |
| `vercel.json`, `public/_redirects`, `public/.htaccess` | Hosting route fallback (Vercel, Netlify, Apache/LiteSpeed e.g. Hostinger) |

## Local setup

Use Node.js 24.x (checked on 24.16.0 with npm 11.13.0); the repository does not
pin a runtime version. Use the committed npm lockfile.

```powershell
git clone https://github.com/eyadismail133/WatchWise-frontend.git
cd WatchWise-frontend
npm ci
npm run dev
```

Start the configured backend separately at `http://localhost:3000` and open
`http://localhost:5173`. Use `localhost` consistently for origins/cookies. If Vite
selects another port, stop the other server or update backend `TRUSTED_ORIGINS`.
The frontend does not provision PostgreSQL or provider credentials.

For local development, leave both API origins unset or empty. Vite proxies `/api`
to port 3000, keeping browser requests on the frontend origin. The paired local
setup already has an ignored `.env` configured this way. Its API uses the supplied
shared Neon database; localhost does not isolate that database for mutation tests.
Cloudinary is deliberately unset at the user's request; avatar uploads are deferred.

### Environment

Optional values belong in ignored `.env`; `.env.example` contains public examples.
Every `VITE_*` value is public browser configuration. Never put database, auth,
TMDB, or Groq secrets here.

| Variable | Purpose |
| --- | --- |
| `VITE_BACKEND_URL` | Backend origin; takes precedence over the legacy variable |
| `VITE_API_URL` | Legacy backend origin fallback |

For a separately hosted API, use its origin without a trailing slash or `/api`
suffix. Resolution is `VITE_BACKEND_URL ?? VITE_API_URL ?? ""`; an empty
higher-priority value does not fall back. Align backend trusted origins/cookies
with the frontend host. Restart Vite after env changes; production values are
embedded at build time. Backend-only secrets belong in the backend environment.
Profile pictures no longer use public Cloudinary variables. The backend signs
each upload (`CLOUDINARY_URL` in the backend environment).

## Commands and hosting

| Command | Effect |
| --- | --- |
| `npm ci` | Install locked dependencies |
| `npm run dev` | Start Vite with local `/api` proxy |
| `npm run build` | Run `tsc -b` and create `dist/` |
| `npm run check:bundle` | Inspect the completed production build, enforce the 500 kB JavaScript chunk budget, and report initial static imports |
| `npm run lint` | Run ESLint |
| `npm exec -- vitest run` | Run runtime tests once; no `npm test` script exists |
| `npm run typecheck:contract` | Check declarations/type fixtures with `skipLibCheck: false` |
| `npm run preview` | Preview `dist/` with the inherited local API proxy |

Preview normally uses `http://localhost:4173`; include it in backend trusted
origins for auth. Static hosting does not inherit Vite's proxy. Without an API
reverse proxy, build with an explicit backend origin. Vercel rewrites browser
paths to `index.html`, not `/api` to the backend; other hosts need an equivalent
SPA fallback. Deployment is a separate authorized action.

### Hostinger (or any Apache/LiteSpeed static host)

`public/.htaccess` is copied into `dist/` and does what `vercel.json` does:
serve real files, then prerendered pages (`/about` → `about.html`,
`/guides/:slug` → `guides/:slug.html`), then fall back to `index.html`. Hashed
assets get long cache lifetimes; HTML is revalidated.

Planned production layout (the main domain hosts a separate portfolio):

| Part | Host | Address |
| --- | --- | --- |
| Frontend (`dist/`) | Hostinger, own subdomain website | `https://watchwise.eioverse.com` |
| Backend | Vercel project with a custom domain | `https://watchwise-api.eioverse.com` |

Keep both on subdomains of the same registrable domain so the browser treats the
API's auth cookies as same-site. Build with
`VITE_BACKEND_URL=https://watchwise-api.eioverse.com` and
`VITE_SITE_URL=https://watchwise.eioverse.com` (canonical links and
`sitemap.xml`). The backend then needs `TRUSTED_ORIGINS` to include the frontend
origin and `BETTER_AUTH_URL` set to the API origin.

Home and the application shell load immediately. Secondary routes load on demand
inside the persistent shell with an accessible loading status. Production builds
emit a Vite manifest; run `npm run check:bundle` after `npm run build`. The check
includes shared static imports in the initial JavaScript total and verifies that
TitleDetail is deferred. Splitting a shared vendor chunk does not remove its
download cost. Keep Vite's default 500 kB warning threshold and measure the full
initial graph when comparing future changes.

## API contract synchronization

The typed client imports `AppRouter` from checked-in `src/contracts/app-router.d.ts`.
Normal frontend install/build needs neither a sibling backend checkout nor a
running API. The declaration contains no backend runtime code or credentials.

When backend procedures or inferred types change, run these in the backend:

```powershell
npm run contract:generate
npm run contract:check
```

The default destination is sibling `WatchWise-frontend/src/contracts/app-router.d.ts`.
For other layouts, append `-- --out "C:/path/to/frontend/src/contracts/app-router.d.ts"`
to either command. Include the regenerated declaration with the corresponding
frontend change, then run build, lint, Vitest, and `typecheck:contract`. Check mode
rejects drift without rewriting the target. Do not manually edit the declaration.

The generator records backend baseline `ed81891c5cfd59afa852bad930fdb9c3b8d14e4b`
and a hash of current source/type dependencies, config, lockfile, schema, and
generator, normalized to LF. It reads types without starting the API or accessing
the database. Backend tooling passed independent GPT-6.1 Sol review.

The declaration needs `@trpc/server` matching the installed tRPC clients (currently
11.17.0) and the `zod-v3` npm alias for backend Zod 3 declarations. The app keeps
Zod 4. These are development type dependencies; frontend Prisma is unnecessary.
Testing Library and jsdom are development dependencies for mounted React tests.

An exact-path ESLint exception applies only to `src/contracts/app-router.d.ts`:
`no-explicit-any` is disabled for eight compiler-emitted Zod error metadata types,
and `no-empty-object-type` permits generated single-extends interfaces such as
`JsonArray`. Handwritten code keeps its existing lint rules.

## Cleanup and verification record

The cleanup replaces untyped tRPC calls with the actual API contract, separates
UI variants/contexts for Fast Refresh, uses external-store subscriptions for
mobile/carousel state, and cancels radar animation work on unmount. Profile
edits use per-field overrides so untouched fields follow refetches and saves
send only edited values. Skipped watchlist statuses retain their badge;
recommendation feedback controls require a working callback.

Profile editing refreshes queries when the account changes and rejects cached
data belonging to another user. Current-account drafts survive background query
errors; missing/current-owner failures offer retry. Save redirects use the
successful rename or existing server username, including when an invalid empty
username draft is skipped.

Codex independently ran these earlier cleanup checks on 2026-10-16, before the
bundle/artwork delivery described below:

| Check | Result |
| --- | --- |
| `npm ci --no-audit --no-fund` | Pass: 503 packages; a transitive development dependency reports a deprecation warning; vulnerability audit not run |
| `npm run lint` | Pass: zero errors and zero warnings |
| `npm exec -- vitest run` | Pass: 11 tests across three files |
| `npm run build` | Pass; JavaScript chunk 759.41 kB (233.15 kB gzip), above the existing 500 kB warning threshold |
| `npm run typecheck:contract` | Pass with `skipLibCheck: false` |
| `npm ls @trpc/client @trpc/server @trpc/react-query --depth=1` | Pass; aligned at 11.17.0 |
| Backend `npm run contract:check` | Pass: zero drift |
| `git diff --check` | Pass; Git reports expected Windows LF/CRLF conversion notices |

The suite has two URL tests, one mounted mobile subscription test, and eight
profile tests: signed-out redirect, empty-username save, account/cache transitions,
clearing all featured choices, explicit false privacy across refetch, five-title
limit/replacement order, background errors retaining drafts, and initial error/retry.
Type fixtures separately check IDs, pagination, dates, and rejected procedures.
Independent GPT-6.1 Sol review returned **APPROVED** for the entire changeset on
2026-10-16 after rerunning the relevant gates and reviewing production code,
tests, and all nine documentation files. No actionable findings remain.

Browser checks verified catalog browsing, `Arrival` search (18 results), a signed-out
profile-editor redirect to `/login` without render-time React warnings, and no
horizontal overflow at viewport widths 375, 768, and 1440 pixels. Signed-in behavior
is tested with mocks; no live database writes, Groq requests, or Cloudinary uploads
were used. Configured backend secrets were absent from versionable files, and
both real `.env` files are Git-ignored.

Every code/configuration/user-visible changeset must update this README and a
relevant workflow document (`AGENTS.md` or `instructions.md`). If process semantics
are unchanged, still add a workflow verification/change record in that document.

## Historical baseline and remaining work

At initial clone `8e1b17e` on 2026-10-15, build passed with a 757.52 kB JavaScript
chunk (232.58 kB gzip), lint failed with 33 errors and one warning, and the two
existing URL tests passed. These are historical results, not current gate counts.

Further work includes wider auth/mutation/privacy coverage, CI, backend
following-feed privacy and other measured performance improvements. The route
bundle and migration repair now have dedicated delivery checks. See
[instructions.md](instructions.md). Deployment and production database execution
remain separate authorized operations.

## Bundle and detail-page delivery: 2026-10-16

Secondary routes now load on demand while the shell stays mounted. The original
cinematic detail-page layout is retained: artwork sits behind the name, metadata
and controls. The hero grows with its content, uses 420/480/520 pixel minimum
heights at the checked breakpoints, aligns landscape imagery toward the top,
and preserves portrait/error/missing-art fallback behavior. Desktop navigation
starts at 1024 pixels so tablet links no longer overlap the logo.

| Final check | Result |
| --- | --- |
| `npm run lint` | Pass: zero errors/warnings |
| `npm run build` | Pass: TypeScript and Vite; no oversized-chunk warning |
| `npm exec -- vitest run` | Pass: 20 tests in five files, including all 11 earlier regressions |
| `npm run typecheck:contract` | Pass |
| `npm run check:bundle` | Pass: every emitted JS chunk below 500,000 bytes; TitleDetail deferred |
| Bundle corruption probes | Real output accepted; eight malformed/missing/oversized/eager-route cases rejected without changing build files |

Largest JavaScript chunk: **470,853 bytes** (**149,639 gzip**). The actual initial
static import graph includes that entry and **192,930 bytes** of shared React:
**663,783 bytes** (**210,172 gzip**) versus **759,405** (**233,150 gzip**) before
splitting. This saves **95,622 bytes (12.59%) raw**, or **22,978 bytes (9.86%) gzip**
on the initial JavaScript graph. CSS, images, later routes and provider requests
are separate costs. The warning threshold was not increased.

Production preview direct links for movie `1058424` and TV `213562` were visually
checked at widths 375, 768 and 1440. The image stays behind the heading, wrapped
controls remain inside the hero, upper artwork is visible, tablet navigation
does not overlap, and there is no horizontal overflow. Browser console checks
reported no errors/warnings. Poster and failed-image states are covered with
mocked provider responses; no live account mutations were exercised.

Delivery branch: `chore/local-development-cleanup`. The user authorized committing
and pushing the reviewed changes, including the earlier local cleanup. README and
both workflow documents are updated together; production deployment is separate.
Independent GPT-6.1 Sol code/test review returned **APPROVED** after rerunning
build, lint, all 20 tests, strict contract/bundle checks and whitespace validation.
The reviewer also independently rejected ten malformed bundle fixtures.

## Motion redesign and rich TMDB experience: 2026-11-06

The whole UI was redesigned around a "cinematic noir" concept (dark stage, film
grain, gold spotlight, Cinzel/Inter) with Motion animation on every surface. The
dark cinema theme, gold/purple accents, routes and mobile navigation are kept.

**Animation system.** `framer-motion` was replaced by the `motion` package
(`motion/react`, same engine). `MotionConfig reducedMotion="user"` wraps the app,
so OS reduced-motion disables transform/layout animation everywhere. All timings
come from `src/lib/motion.ts`. Routes cross-fade through `AnimatePresence`
(`mode="wait"`; scroll resets after the exit); the header condenses on scroll and
uses a gliding `layoutId` pill (also in the mobile bottom bar); a gold scroll
progress bar sits on top. Cards have 3D tilt + glare on fine pointers, staggered
in-view reveals and animated status buttons.

**New and rebuilt screens.**

| Area | What users get |
| --- | --- |
| Home | Auto-playing hero carousel (Ken Burns crossfade, parallax, poster picker with progress, pauses on hover/focus/hidden tab); Trending (today/week, all/movies/TV), Top 10 with rank numerals, Now in theaters, Popular TV, genre tiles, Trending people, Top rated (movies/TV), Coming soon, Airing today, AI teaser |
| Title detail | Logo-art title, certification, animated score ring, trailer player (privacy-enhanced YouTube embed), where-to-watch logos by region, sticky scroll-spy section nav, keywords, collection banner, full details (budget, box office, original title, languages, studios/networks), cast grid + crew highlights linking to people, TV next/latest episode and a season guide with expandable episodes, video shelf, photo mosaic + swipeable lightbox, TMDB reviews, comments, recommendations and similar titles |
| Person (`/person/:id`) | Portrait, age/birthplace/active years, animated stats, biography, external links, Known-for shelf, filterable filmography (acting/crew, movie/TV, timeline/popular/top rated) and photo gallery |
| Collection (`/collection/:id`) | Saga hero and films in release order |
| Discover | AI pick panel with example prompts, URL-shareable filters: movies/TV, sort, multi-genre, hidden gems, decade, minimum rating, runtime, original language and streaming services in the viewer's region; active-filter chips; infinite "load more" |
| Search | Titles + people in one search, Movies/TV/People tabs with pagination, recent searches (localStorage, optional), popular-now idle state, `?q=` deep links |
| Everywhere | ⌘K / Ctrl+K / `/` quick-search palette (lazy-loaded), skeleton shimmer loading, retry-able error states, cinematic signed-out states, animated 404, TMDB attribution in the footer |

Cards read watchlist status from one cached `watchlist.statusMap` query instead
of one `getByTitle` request per poster.

**Verification (container, Node 22).**

| Check | Result |
| --- | --- |
| `npm run lint` | Pass: zero errors/warnings |
| `npm run build` | Pass; no oversized-chunk warning |
| `npm exec -- vitest run` | Pass: 28 tests in seven files (new MovieCard, PersonDetail and rich TitleDetail cases) |
| `npm run typecheck:contract` | Pass |
| `npm run check:bundle` | Pass: largest chunk 378,239 bytes; TitleDetail deferred |

Motion now has its own `motion-vendor` chunk (145,051 bytes) next to
`react-vendor`. Initial static JavaScript is **716,220 bytes (228,495 gzip)**:
below the original 759,405 but **52,437 bytes above** the 2026-10-16 delivery
(663,783), because Home now ships the carousel, shelves and motion features.
`LazyMotion` + `m` components are the next step if that budget matters.

Browser QA ran a production preview with mocked tRPC responses and generated
local artwork (TMDB, YouTube and image CDNs are unreachable from the build
environment). Home, Discover, Search, movie and TV detail, Person, Collection,
Login, Watchlist, Feed, Taste and 404 were checked at 375, 768 and 1440 px with
no horizontal overflow; the palette, trailer dialog, lightbox, filters and hover
states were exercised. Not verified: live TMDB responses, signed-in mutations,
signed-in Feed/Profile/Taste layouts. Tests use a global jsdom shim
(`src/test-setup.ts`) for `IntersectionObserver`, `ResizeObserver` and
`matchMedia`. This change was not reviewed by GPT-6.1 Sol and is uncommitted.

## New features, AdSense readiness and end-to-end check: 2026-11-06 (second pass)

**New features**

| Feature | Where |
| --- | --- |
| Release calendar: theatrical movies for your country and TV with new episodes, week by week | `/calendar` (also in the header) |
| Episode-ratings heatmap with best/worst/average episode | TV title pages |
| Browse by keyword, studio or network (keyword chips and studio/network logos are now links) | `/browse/:kind/:id` |
| Streaming-region picker remembered per browser (default from the browser language) | Title page, Discover filters, calendar |
| Season/mid-season finale badges; JustWatch attribution wherever availability is shown (required by TMDB) | Title page |

**AdSense readiness.** Rejections for "low value content" usually mean the
reviewer found thin or script-only pages. This change adds:

- Original long-form content in `src/content/site.json`: About, FAQ (10 answers),
  Contact, a full privacy policy (Google AdSense cookies, opt-out links, EEA
  consent, retention, children) and five editorial guides under `/guides`.
- `scripts/prerender.mjs` (runs in `npm run build`): writes `dist/<route>.html`
  for those pages with their own `<title>`, description and full text inside
  `#root`, so crawlers read real content without JavaScript. `vercel.json`
  rewrites those routes to their `.html` files explicitly and sends every other
  route to the SPA (`cleanUrls` broke deep links such as `/title/tv/1396` and
  must not be re-enabled).
- `public/ads.txt` (`pub-3917258623347817`), `public/robots.txt`, richer
  `index.html` metadata and crawlable fallback text, and per-route titles,
  descriptions, Open Graph tags and canonical URLs (`usePageMeta`).
- Set **`VITE_SITE_URL`** (e.g. `https://your-domain`) in the hosting
  environment to also emit `sitemap.xml`, a `Sitemap:` line in robots.txt and
  canonical links. Optionally set **`VITE_CONTACT_EMAIL`** to show an email on
  the Contact page (otherwise it links to GitHub issues).

No code can guarantee AdSense approval; after deploying, request a new review in
AdSense and make sure the site is on your own domain with these pages linked
from the footer.

**Verification.** Lint 0/0, build, 30 Vitest tests (new GuideArticle tests and
heatmap/keyword/attribution assertions), strict contract and bundle gates pass;
initial static JavaScript is 720,037 bytes (guides on Home are lazy-loaded).
End-to-end: the built frontend ran against the real backend, which called a
fake TMDB server returning TMDB-shaped JSON (field names checked against
developer.themoviedb.org). All 25 routes rendered at 1440, 768 and 375 px
without page errors, failing API calls (other than comments, which need the
database) or horizontal overflow; season switching, heatmap, trailer and region
switching were exercised. Live TMDB responses and signed-in flows remain to be
checked on the deployed site.

Live check after deploy (2026-11-06): every new API procedure returned real TMDB
data from the production backend. Fixed in a follow-up: deep links returned
Vercel 404s, the hero poster rail overlapped copy below 1280 px (now `xl` only),
and the calendar now adds worldwide releases when regional data is sparse.

## Smoothness and first-load fix: 2026-11-06

Measured on a real Windows browser while scrolling Home: the median frame went
from **83 ms (~12 fps)** to **~17 ms (~60 fps)** when off-screen sections were
skipped and the full-screen blur/blend effects removed. Changes:

- `.cv-auto` (`content-visibility: auto`) on shelves, detail sections and the
  footer, so off-screen rows are not laid out or painted. ScrollRow has
  compensating padding so hover lift and arrows are not clipped.
- Removed the fixed film-grain blend overlay, `backdrop-blur` outside
  full-screen dialogs (bars are now near-opaque) and every animated
  `filter: blur()`; decorative infinite blur animations are now static.
- Cards load right-sized posters (`w342` with a `w185/w342/w500` srcset) and
  fade them in with CSS instead of a Motion component per image.
- React Query defaults: 5 min `staleTime`, no refetch on window focus, one retry.
- Shorter route transition (0.14 s out, 0.3 s in).

First load no longer shows the old-looking page: `index.html` paints the dark
background immediately, hides the crawler text (`[data-ssg]`) for JavaScript
users and shows a branded splash until the app has painted and fonts are
ready (max 1.2 s). Crawlers without JavaScript still read the full text. Fonts
load via `<link>` in `index.html` instead of a CSS `@import`.

Checks: lint 0/0, build, 30 tests, contract and bundle gates; local end-to-end
sweep at 1440/375 and a no-JS / slow-JS first-paint check passed.

## Hero fixes and old-design cleanup: 2026-11-06

- While trending data loads, the home hero now shows a skeleton in the new
  style (the old intro banner and `assets/home background.png` are deleted).
- The carousel no longer pauses whenever the mouse is over the (full-screen)
  hero, and clicking a poster/dot no longer pauses it forever. It pauses only
  while hovering the poster rail, while keyboard focus is inside, or while the
  tab is hidden. Slide copy remounts per slide instead of waiting on an exit
  animation, which could leave the old title stuck on screen.
- Removed unused legacy components (`RecommendationCard`, `MoodChip`,
  `AuthLayoutSkeleton`).
- New `HeroCarousel.test.tsx` covers autoplay with the mouse over the hero,
  autoplay after picking a slide, and the loading skeleton. 33 tests pass.


## Hostinger routing: 2026-11-27

Added `public/.htaccess` so Apache/LiteSpeed hosts (Hostinger) serve the same
routes as `vercel.json`. Checks run locally with
`VITE_BACKEND_URL=https://watchwise-api.eioverse.com` and
`VITE_SITE_URL=https://watchwise.eioverse.com`: `npm ci`, build + prerender (12
routes and sitemap), `check:bundle` pass, lint clean, 33 Vitest tests pass,
`typecheck:contract` pass, `git diff --check` clean; `dist/` contains `.htaccess`.
Not yet verified: the rewrite rules on the live Hostinger server and the
cross-subdomain login (both need the deployment). The Antigravity/Sol relay was
not run for this change.

## Dependency security update: 2026-11-27

`npm audit fix` upgraded `better-auth` 1.6.11 → 1.7.28 and other packages.
Better Auth 1.7 client types need `strictNullChecks`, which is now on in
`tsconfig.app.json` (it caught nothing new beyond nullable list items, fixed in the
backend contract). Contract snapshot regenerated. Checks: build + prerender,
bundle check pass (initial closure 727,660 bytes, up from 716,220 mainly from the
newer auth client), lint, 33 tests, `typecheck:contract`, `git diff --check`.
Remaining audit item: `zod` 3 via the `zod-v3` alias, which needs the Zod 4
contract migration.

## Performance pass: 2026-11-27

Measured in a real Chrome on the live Hostinger site (Lighthouse and PageSpeed
could not run: Hostinger's CDN returns 403 to automated Chrome, and the public
PageSpeed API quota was exhausted). Findings and fixes:

| Finding | Fix |
| --- | --- |
| Navbar logo 98 kB PNG (677 px) shown at 66x36; same file used as favicon | `assets/WatchWise_logo_nav.webp` (200 px, 6 kB) and `assets/WatchWise_favicon.png` (64 px, 2.4 kB) |
| Hero rail thumbnails loaded TMDB `w500` posters to show them at 56 to 96 px | Rail uses `w185` |
| Hero backdrop always `w1280`, even on phones | `srcset` with `w780`/`w1280`, `sizes="100vw"`, `fetchpriority="high"` |
| `image.tmdb.org` preconnect had `crossorigin`, which images do not use, so it was wasted | Plain preconnect; added a credentialed preconnect to `VITE_BACKEND_URL` |
| API data on the critical path: 0.5 s warm, 2.6 to 3 s cold | Backend now edge-caches public TMDB batches (see backend README) |

Not changed: AdSense scripts (about 220 kB, already async); Hostinger server
cache is off (HTML is revalidated, assets are hashed and cached for a year).
Checks: build + prerender, bundle check (initial closure 727,937 bytes), lint,
34 tests (new hero artwork test), `typecheck:contract`, `git diff --check`.

## hPanel speed test and fixes: 2026-11-27

Hostinger's Page Speed test (Lighthouse) before these fixes: desktop 65 (LCP
2.0 s, TBT 450 ms), mobile 46 (FCP 3.3 s, LCP 7.1 s, TBT 780 ms). hPanel's
vulnerability scan flagged `@trpc/server` 11.17.0. Changes:

- `@trpc/client`, `@trpc/react-query` and `@trpc/server` upgraded to 11.32.2.
- `src/providers/trpc.tsx` uses `splitLink`: queries with
  `context: { skipBatch: true }` go out alone. The home hero's trending query uses
  it, so the largest paint no longer waits for the nine other home queries.
- Google Fonts CSS is preloaded and applied on load instead of blocking render
  (`display=swap`; `<noscript>` fallback).
- `public/.htaccess`: hashed assets get `Cache-Control: public,
  max-age=31536000, immutable` (Hostinger served JS and images with 7 days), and
  HSTS so repeat visitors skip the http to https redirect.

AdSense stays a plain async `<script>` in `<head>`: without a
`google-adsense-account` meta tag, that snippet is what AdSense verification
looks for, so deferring it could affect approval.
Checks: build + prerender, bundle check (initial closure 719,419 bytes), lint,
34 tests, `typecheck:contract`, `tsc -b`, `git diff --check`.

## Load path and AI visibility: 2026-11-27

Starting point (hPanel Page Speed): desktop 77, mobile 52 (LCP 7.3 s); hPanel AI
visibility 58 (grade D). Changes:

**Load path**
- `index.html` starts the hero's `movie.trending` request on `/` before the app
  JS loads, and adds a `<link rel="preload" as="image">` for the first backdrop
  (same `srcset`/`sizes` as the hero) as soon as the data arrives.
  `src/lib/hero-prefetch.ts` hands that in-flight response to the tRPC link
  when the URL matches exactly, so there is no second request.
- The first hero backdrop no longer fades in from opacity 0 (that delayed the
  largest paint by up to 1.2 s); later slides still crossfade.
- The boot splash waits at most 200 ms for web fonts (it was 1.2 s).
- AdSense: verification uses the `google-adsense-account` meta tag; the
  `adsbygoogle.js` script is injected on first interaction or 4 s after `load`.

**AI visibility**
- `scripts/prerender.mjs` now also writes: Organization + WebSite (with
  SearchAction) JSON-LD on every page, the home canonical link, `lastmod` in
  `sitemap.xml`, `llms.txt`, a Markdown twin of each content page (`index.md`,
  `about.md`, ...) and `404.html`. Set `VITE_CONTACT_EMAIL` to add a
  machine-readable email to the Organization contact point.
- `public/robots.txt` declares Content Signals: `search=yes, ai-input=yes,
  ai-train=no` (change `ai-train` if you want to allow model training).
- `public/.htaccess`: agents sending `Accept: text/markdown` get the Markdown
  twin; known app routes get the SPA shell; any other path returns a real 404
  (`404.html` still renders the app's Not Found page); the homepage sends `Link`
  headers for `llms.txt`, `index.md` and `sitemap.xml`.
- `src/lib/webmcp.ts` registers two read-only WebMCP tools (`search_titles`,
  `get_trending`) when the browser offers `navigator.modelContext`.
- Not done: an MCP Server Card. There is no MCP server to describe, and
  publishing one would be misleading.

Checks: build + prerender, bundle check (initial closure 721,449 bytes), lint,
38 tests (new: hero prefetch hand-off, WebMCP tools), `typecheck:contract`,
`git diff --check`.
Live check after deploy: app routes 200, unknown paths 404 with the app's Not
Found page, Markdown served for `Accept: text/markdown`, `llms.txt`/sitemap/
robots correct. Fix: LiteSpeed sent the escaped quotes of the `Link` header
literally and duplicated it, so it is now one single-quoted `Header set`.
hPanel AI visibility after this deploy: 58 → 93 (Grade A, "Agent-ready"). Then
added per-page JSON-LD (`WebPage`/`AboutPage`/`ContactPage`, `FAQPage` with the
10 FAQ items, `Article` on guides) for the "several schema types" check. Still
open: Organization completeness (needs `VITE_CONTACT_EMAIL`) and an MCP Server
Card (no MCP server exists).

## Mobile startup and MCP card: 2026-11-27

Measured locally with Lighthouse mobile (simulated throttling) against a
production build served by `vite preview`, with `/api` forwarded to the live API
(`VITE_PROXY_TARGET=https://watchwise-api.eioverse.com`). Median of 3–5 runs:

| Step | Score | TBT |
| --- | --- | --- |
| Before | ~60 | ~970 ms |
| Rows render near the viewport only (`ScrollRow`) | ~67 | ~510 ms |
| Shelves build 6 cards first, the rest in an idle transition | ~69 | ~450 ms |
| Account menu (Radix dropdown) lazy-loaded as `UserMenu` | ~72 | ~410 ms |
| `sonner` and the Toaster loaded on demand (`src/lib/toast.ts`) | ~74 | ~390 ms |

Also: the app CSS loads as a self-applying preload (`vite.config.ts` plugin;
`main.tsx` keeps the splash until it applies), the splash shows the hero
backdrop as soon as its URL is known, and the AdSense fallback timer is 8 s.
Initial closure: 630,450 bytes (204 kB gzip), down from 721,449.

`scripts/prerender.mjs` now writes `/.well-known/mcp/server-card.json` (and
`/.well-known/mcp.json`) describing the backend's read-only MCP server at
`<VITE_BACKEND_URL>/api/mcp`, and puts `VITE_CONTACT_EMAIL` on the contact page
(`mailto:`) and in the Organization JSON-LD.
Checks: build + prerender, bundle check, lint, 38 tests, `typecheck:contract`,
`git diff --check`.

Google Search Console 2026-11-28: `public/googlee5b8f5f5afd97e26.html` is the
HTML-file ownership proof for `https://watchwise.eioverse.com/`. Keep it;
removing it un-verifies the property.

## Contract hash refresh: 2026-11-28

`src/contracts/app-router.d.ts` was regenerated after the backend moved its
MCP and OpenAI imports to load on first use. Only the source hash in the header
changed; the router types are identical. No UI or runtime change.

## "Watch free" highlight: 2026-11-28

"Where to watch" on title pages now lists TMDB's free and ad-supported offers
first, as a gold **Watch free** group (e.g. Tubi, Pluto TV, Kanopy), with the
hint "Free with ads or with a library card" in the full section. The hero
strip keeps the group first in compact form. Data is unchanged: it is the
existing `watchProviders.free` list (TMDB `free` + `ads`), so no backend,
contract or API change. File: `src/components/title/WatchProviders.tsx`, test
`WatchProviders.test.tsx` (order, highlight label, accessible link names,
empty free list).

Checks: lint 0/0, 41 tests in 12 files, `typecheck:contract`, build +
prerender, bundle check (initial closure 630,157 bytes), `git diff --check`.
Browser QA on the production build against the live API (read-only): The
Hunger Games (TMDB 70160, region US) at 1440/768/375 with no horizontal
overflow. Implemented directly by Claude; the Sol review has not run yet.

## Social phase 1: profiles, friends on titles, taste match: 2026-11-28

- **Profile setup without a username:** new route `/settings/profile` (the
  existing edit page). "Set a username →" in the user menu and the mobile
  menu's "Set up profile" now open it. Before this, users without a username
  (for example new Google sign-ins) had no way to reach it. After saving with
  no username, the page no longer navigates to `/u/`.
- **Profile pictures:** `src/lib/cloudinary.ts` (`useAvatarUpload`) asks the
  backend for signed parameters, uploads directly to Cloudinary, then saves the
  URL. The edit page adds Remove, a file-type and 5 MB check, and lets you
  choose the same file again after an error. Sign-up now creates the account
  first and then uploads the photo. A failed upload is a warning, not a failed
  sign-up. The unused unsigned-preset variables were removed.
- **Friends on titles:** title pages show "Rana and 2 others have this", with
  each person's status/rating/favorite and the friends' average rating
  (`components/social/FriendsOnTitle.tsx`). Movie cards show a small avatar
  stack (`FriendAvatars`) from one cached `social.friendSignals` query
  (`hooks/useFriends.ts`), with no request per poster. The badge fades on hover so
  the synopsis stays readable.
- **Taste match:** other people's profiles show a match ring, a label, shared
  loves, where you disagree and "you could watch together"
  (`components/social/TasteMatchCard.tsx`). Signed-out viewers see a sign-in
  prompt.
- **People like you:** `components/social/PeopleLikeYou.tsx` replaces the
  feed's `searchUsers({ q: "a" })` placeholder. It is in the sidebar on
  desktop, a scrolling row on mobile (previously hidden there), and on `/users`.
- **Feed fixes:** "Load more" on `/feed` and on profile activity never loaded
  anything (the cursor state was never used). Both now use `useInfiniteQuery`.
  Following or unfollowing refreshes counts, the feed and friend badges.
- Fixed a stray duplicated `{currentUserRating}/5` in `MovieCard`.

Checks: lint 0/0, 45 tests in 13 files (new friend-badge, movie/tv identity
and wording tests), `typecheck:contract`, build + prerender, bundle check
(initial closure 632,432 bytes, `TitleDetail` still deferred). Browser QA on
the production build against the live API, signed out (the live API does not
have the new procedures yet): title page, `/settings/profile` → `/login`,
`/users`, and a public profile at 375 px with no horizontal overflow and no
console errors. Not run: signed-in flows end to end (they need the new
backend deployed), a real upload, and the GPT-6.1 Sol review. Implemented
directly by Claude at the user's request.

## Settings route on Hostinger: 2026-11-28

After the social phase 1 deploy, loading `/settings/profile` directly
returned 404 on Hostinger: `public/.htaccess` lists app routes explicitly, and
the new route was missing. It is now in the list. `vercel.json` already sends
unknown paths to the app shell, so it did not need a change. When adding a
route to `src/App.tsx`, also add it to `public/.htaccess`.

## Contract refresh for avatar upload fix: 2026-11-28

`src/contracts/app-router.d.ts` was regenerated after the backend changed the
fields of `user.avatarUploadParams` (`folder` removed; path now in `public_id`;
`invalidate` added). The client forwards the signed fields as given, so no UI
code changed.

## Social phase 2: Blend, send to a friend, notifications: 2026-11-28

- **Blend** (`/blend/:username`, `src/pages/Blend.tsx`): you and another
  person side by side with your match ring, plus "You both want to watch",
  "<name> loved, you haven't seen", "You loved, <name> hasn't seen" and each
  person's list. A **Pick something for tonight** button draws a random title.
  It opens from a **Blend** button on profiles with a public watchlist.
- **Send to a friend** (`components/social/SendToFriendDialog.tsx`) on title
  pages: search your followers, pick up to 10, add an optional note, send.
  People you already sent it to are marked.
- **Notifications:** a bell with an unread badge in the navbar
  (`NotificationBell`, polled every 60 s). Closing it marks the notifications
  read. **Inbox** (`/inbox`) has three tabs: Notifications, For you
  (suggestions you can add to your watchlist or dismiss) and Sent (shows
  whether each person watched your pick).
- `timeAgo` moved to `src/lib/time.ts`; `notificationLink` is in
  `src/lib/notifications.ts`.
- `public/.htaccess` lists `/inbox` and `/blend/:username`.

Checks: lint 0/0, 49 tests in 15 files (new: `SendToFriendDialog`,
`notifications`), `typecheck:contract`, build + prerender, bundle check
(initial closure 633,535 bytes, `TitleDetail` deferred). Browser QA on the
production build, signed out: `/inbox` and `/blend/mama` show the sign-in
state, and the title page shows the Send button with no overflow at 375 px and
no console errors. Signed-in flows need the backend and its migration live.

## Social phase 3: reactions, Taste DNA, badges, Wrapped: 2026-11-28

- **Reactions:** every feed and profile activity item has 🔥 ❤️ 😂 😮 😢
  buttons (`components/social/ReactionBar.tsx`, helpers in
  `src/lib/reactions.ts`). A tap updates at once and rolls back if the server
  refuses; tapping again removes it. The owner gets a notification.
- **Taste DNA tab** on profiles (`components/social/TasteDNA.tsx`): taste
  personality, watched / movie-hours / average-rating / badge counts, a genre
  DNA bar, decade and rating bars, top directors, and a badge grid with
  progress bars for locked badges. The tab row now scrolls sideways on narrow
  screens.
- **Wrapped** (`/u/:username/wrapped?year=`, `src/pages/Wrapped.tsx`): one
  card each for titles watched, screen time, personality, favorite of the
  year, busiest month, taste twin, hottest take, and first and latest watch.
  It has a year switcher and a Share button (share sheet, or copy link).
  `public/.htaccess` allows `/u/:username/wrapped`.

Checks: lint 0/0, 54 tests in 17 files (new: `ReactionBar`, `reactions`),
`typecheck:contract`, build + prerender, bundle check (initial closure
633,806 bytes). Browser QA at 375 px on the production build: profile tabs
scroll without page overflow, and Wrapped renders its shell. Live data needs
the backend deploy.

## Card quick actions fix: 2026-11-28

On desktop, clicking a card's **Add to watchlist** or **Mark watched** button
opened the title page instead. The hover tilt used `transform-style:
preserve-3d`, so the browser depth-sorted the poster link above the buttons.
At the button's center, `document.elementFromPoint` returned the
`/title/movie/1726` link. The tilt is now flat (rotation without
`preserve-3d`), so the buttons stay on top. Checked on the production build:
all 15 visible buttons on `/discover` get the click while hovered. A real
click on "Add Iron Man to watchlist" stays on `/discover` and shows the
sign-in toast (signed out). At 375 px, 8/8 buttons get the tap. Lint, 54 tests
and the bundle check pass. jsdom can't reproduce 3D hit-testing, so there is
no automated regression test for this.

## Back keeps your place, and search filters: 2026-11-28

- **Back/Forward returns to where you were.** `App.tsx` used to scroll to the
  top after every page change, Back included. `src/hooks/useScrollMemory.ts`
  now saves the scroll position per history entry (session storage) and sets
  `history.scrollRestoration` to `manual`. A new page (link) starts at the
  top. Back/Forward restores the saved position, retrying for up to 2.5 s
  while lazy pages and queries grow the page, and stops if you scroll.
  Changing filters on the same page keeps your scroll.
  `src/hooks/useHistoryState.ts` remembers state per history entry. Discover
  and Search use it for their "Load more" page count, so Back brings back
  every page you had loaded.
- **Search filters:** before you type a query, the All/Movies/TV/People
  filter used to do nothing ("Popular right now" was always a mixed list).
  It now shows popular movies, shows or people (weekly trending people, like
  Home, since TMDB's daily list surfaced adult performers). Search also
  follows URL changes while it stays open (quick search, Back/Forward) and
  ignores unknown `?tab=` values. On screens 420 px or narrower, segmented
  controls hide their icons so all four options fit instead of People being
  cut off.

Checks: lint 0/0, 59 tests in 19 files (new: `Search`, `useHistoryState`),
`typecheck:contract`, build, bundle check (initial closure 635,853 bytes).
Browser QA on the production build against the live API:
- Home: scrolled to 1694 px, opened a title (it starts at 0), pressed Back,
  landed at 1686 px.
- Discover with Horror + 1990s: 1192 px → Back → 1187 px, filters kept.
  Forward opens the title at the top.
- Discover after two "Load more": 3967 px → Back → 3959 px, all pages back.
- At 375 px the Search filters fit, and TV/People switch the popular lists.
- Discover's filters (genre, decade, language, runtime, streaming service)
  were already working: 20,001 → 3 results.

## Your rating on the title page: 2026-11-28

- Title pages now show a **Your rating** row under the action buttons: your
  stars and score (for example 4/5), with **Change**, or "Not rated yet" with
  **Rate it** for watched titles. It is hidden while signed out and for titles
  only on your want-to-watch list. The rating dialog starts from your current
  rating, and its button says "Update rating" when changing one.
- **Fixed a lost-rating bug** on both the title page and movie cards. After
  "Mark Watched" on a title not yet in your library, the dialog opened before
  the watchlist query had refetched, so a quick rating was ignored. The
  dialog now rates the row returned by the add mutation. The "Rated n/5"
  toast appears only after the save succeeds.

Checks: lint 0/0, 63 tests in 19 files (4 new in `TitleDetail.test.tsx`: shows
and changes my rating, "Rate it" for unrated, quick rating after Mark Watched
is saved, no row for want-to-watch), `typecheck:contract`, build, bundle
check (initial closure 636,003 bytes), `git diff --check`. The production
build renders the title page signed out with no rating row. The signed-in
display is covered by tests, not by a live account.

Correction to the previous record: its lint result was misread. The new
`Search.test.tsx` had a `react-hooks/globals` error. It is fixed here
(the probe now navigates through a button), and lint is clean.

## Profile links and Find people: 2026-11-30

- Every profile link now uses `profilePath(user)` (`src/lib/profile.ts`): the
  username, or `/u/user-<id>` for people without one. Before, those links
  pointed at `#` (the current page), so clicking a user like "rana" in Find
  people did nothing. This covers user cards, the user menu search, feed and
  comment avatars, friends on titles, People like you, the inbox, Wrapped and
  notifications. The profile page uses the address from the URL for all its
  queries. Your own menu entry opens your profile even without a username.
- **Find people** (`/users`) is reachable again: from the account menu (with
  **Inbox**), the mobile menu, a button on the Feed page, and a link in
  "People like you".

Checks: lint 0/0, 65 tests in 20 files (new `UserCard.test.tsx`),
`typecheck:contract`, build, bundle check. On the production build, searching
"ra" in Find people links rana to `/u/user-27`. Opening it needs the backend
change deployed.

## Regenerate limit message: 2026-12-15

The backend now limits Regenerate on the taste profile (1 a minute and 5 a
day per person). When a press is refused (`TOO_MANY_REQUESTS`), the toast
shows the backend's message, such as "You've regenerated your taste profile
5 times today. You can do it again in about 19 hours.", in place of "Failed
to regenerate — try again.". Other errors keep the old toast. The saved
profile stays on screen. Needs the backend change deployed to see the limit.

## Taste profile build limit: 2026-12-16

The backend now limits the automatic taste profile build that runs when the
page opens with no fresh saved profile (1 build per 10 minutes and 3 a day per
person), and waits 10 minutes after a failed build before asking the AI again.
The page no longer retries a failed build on its own (`retry: false` on
`movie.getAiTasteProfile`), since that retry would only be refused. When the
build fails or is refused, a short note under the header says so (the
backend's message for `TOO_MANY_REQUESTS`, a fixed message otherwise); the
placeholder profile still shows below it. When the backend has an older saved
profile, it returns that instead and no note shows. Needs the backend change
deployed to see the limit.

Checks: lint clean, 69 tests in 21 files (new `TasteProfile.test.tsx`: no
automatic retry, the limit message, the fixed message, no note on success),
`typecheck:contract`, build. The contract snapshot changes only its source
hash (no type change).
