# Project memory — pilotindia.com static clone

## What this project is
Offline static mirror of `https://pilotindia.com`, served locally by `serve.mjs`.
Source site: WordPress 7.1 + Divi 4.27.8 + Elementor 4.2.3, behind the **Airlift** (`bv-*`)
performance plugin. Rank Math supplies the sitemaps.

## Knowledge base

### Site facts
- Sitemap index: `https://pilotindia.com/sitemap_index.xml` → `page-sitemap.xml` (9),
  `post-sitemap.xml` (83), `category-sitemap.xml` (5). `robots.txt` allows `*`.
- `sitemap.xml` and `wp-sitemap.xml` both return the homepage HTML, not XML — use
  `sitemap_index.xml`.
- Contact: +91 22 6604 7000, info@pilotindia.com, 24 Sona Udyog, Parsi Panchayat Road,
  Andheri East, Mumbai 400069.

### Gotchas hit while cloning (worth remembering)
1. **Airlift hides asset URLs from the HTML.** There are zero `<script src>` tags. Script and
   stylesheet URLs live JSON-escaped (`https:\/\/pilotindia.com\/...`) inside
   `<script id="bv-dl-scripts-list">` / `bv-dl-styles-list`. A plain attribute-rewriting
   crawler captures no JavaScript at all. `tools/fix.mjs` exists solely to recover these.
2. **`url(` regex must be anchored.** A naive `/url\(...\)/` also matches JS identifiers such
   as `bv_replace_lazyloaded_image_url(element2)`, silently corrupting bundles. Use
   `/(?<![\w-])url\(/`. This bit once and produced broken lazy-loading.
3. **Some `.css` files contain JavaScript** (`wpo-minify-header-*.css` carries the Airlift
   runtime), so CSS post-processing must be safe against JS syntax.
4. **Google Fonts URLs are extensionless** (`fonts.googleapis.com/css?family=...`). Saved as
   `.bin` they get served as octet-stream and the browser refuses them as a stylesheet — force
   a `.css` extension and key the cache on the query string, not just the pathname.
5. The live site's own about-us page is missing its Font Awesome footer icons — that is **not**
   a cloning defect; the clone reproduces it faithfully.

### Footer redesign (custom, not from the live site)
- Brand orange sampled from the logo: **#F58634**. Footer ground `#0a0a0a`, headings white,
  body `#9a9a9a`.
- Owned by `tools/footer.mjs` + `assets/css/pi-footer.css`. Re-running the script re-generates
  the footer on all 125 pages (it recognises both the original Divi block and its own output, so
  it is idempotent and safe to re-run after a fresh crawl).
- **Specificity trap:** the theme ships
  `a:-webkit-any-link{color:-webkit-link;text-decoration:underline}` — specificity (0,1,1). Any
  new anchor styling on this site must be at least that specific or links silently fall back to
  browser-default blue and underlined. Scope as `.pi-footer .x a` or `.pi-footer a.x`.
- Font Awesome is unreliable here (Airlift lazy-loads it and it fails on interior pages, on the
  live site too) — use inline SVG for icons.

### Navbar redesign + page-wide radius scale
- `tools/navbar.mjs` + `assets/css/pi-nav.css` + `assets/js/pi-nav.js` own the nav on all 125
  pages; idempotent, safe to re-run after a fresh crawl.
- **Never keep Divi's `id="main-header"` / `id="main-footer"` on replacement chrome.** Divi
  ships `#main-header{position:fixed!important;width:100%}`, so a custom bar with side margins
  becomes viewport-width *plus* the margins and overflows right. Our blocks use `id="pi-nav"`
  and `id="pi-footer"`.
- Radius scale locked page-wide: shells 15px, controls 10px, pills 999px.
- Original site contrast defect (reproduced, then fixed in the new nav):
  `#top-menu a{color:rgba(0,0,0,0.6)}` puts dark grey text on the black bar.

### Two traps when probing pages with headless Chrome here
- Injected debug scripts must not contain a literal newline inside a JS string; generating
  `join("
")` through a shell heredoc silently produces a SyntaxError and the probe writes
  nothing. Join with a visible separator instead.
- Headless Chrome on Windows clamps the window to about **504px** wide. `--window-size=420`
  yields a 504px page cropped to a 420px image, which looks exactly like a broken mobile
  layout. Test mobile at 504px or wider.

### Satellite sites mirrored into the clone
- Four sibling sites live under `pilotindia-clone/sites/`: `spray-guns` (pilotsprayguns.com),
  `airless` (pilotairless.com), `welding` (pilotwelding.com), `office` (pilotofficeproducts.com).
  Clone total 714 pages / 737 MB.
- `tools/mirror-site.mjs <slug>` crawls one satellite; `tools/crosslink.mjs` then internalises
  every absolute Pilot-domain URL across all five mirrors. Run crosslink *after* any new crawl.
- **Satellites keep their own header/footer.** `tools/navbar.mjs` and `tools/footer.mjs` skip
  `sites/` deliberately - do not remove that guard.
- **String-replacement ordering trap:** when substituting a set of matched URLs with
  `split(hit).join(out)`, sort hits longest-first. A bare `https://pilotindia.com` otherwise gets
  replaced inside `https://pilotindia.com/power-tools/` and leaves a dangling tail
  (`index.htmlpower-tools/`). This cost 1,188 broken links; `tools/repair-links.mjs` fixes that
  specific damage shape.

### Upstream defects on the live Pilot sites (do not chase these as mirror bugs)
- pilotsprayguns.com carries **injected SEO spam**: Polish casino / betting pages. The crawler
  filters them out. Worth reporting to whoever administers that site.
- pilotairless.com (108 files) and pilotwelding.com (84 files) reference images their own servers
  return 404 for, in both the `/wp-content/` and `//wp-content/` forms.

### Central theme (one file drives palette + fonts)
- `pilotindia-clone/theme/theme.css` is the single source of truth; `tools/theme.mjs` builds it
  and wires everything up. Idempotent, and it never overwrites theme.css once it exists.
- It works by **tokenising literals**, not by an override layer:
  `color:#e09900` becomes `color:var(--pi-accent-legacy,#e09900)`. Original stays as fallback.
- **Divi keeps most brand colour in per-page inline `<style>` blocks** (14 per page, ~122 KB),
  not in the external CSS. Tokenising only `.css` files themes the chrome and leaves the page
  body hardcoded. Always do both passes.
- Real brand oranges on this site: `#e09900` (legacy theme, 3457 inline uses), `#ee833e` (Divi
  section headings, only in inline CSS), `#d39000` (hover), `#ce8742`, `#ff6900`, plus the logo
  `#f58634`. `#fcb900` / `#f15b5f` are unused WordPress block-palette presets - leave them.
- Never tokenise icon fonts (Font Awesome, ETmodules, eicons) - swapping them replaces icons
  with letters. Mask `url(...)` before rewriting hexes or you corrupt `data:` SVG URIs.
- The nav/footer declare their own `--pi-ink` / `--pi-text`, which would shadow the root names,
  so they read `--pi-ink-token` etc., defined at `:root` as aliases of the friendly names.

### Home page (rebuilt 2026-09-17)
- Owned by `tools/home.mjs` + `assets/css/pi-home.css` + `assets/css/pi-footer2.css` +
  `assets/js/pi-home.js`. Idempotent: it replaces whatever sits between the nav and the footer.
- 8 sections, 8 different layout families, all content and imagery taken from Pilot's own pages
  (About Us copy and facility photos, the product slider images, real blog posts).
- Footer v2 (.pi-f2) is now on ALL pages (tools/footer2.mjs copies it from the generated home page); footer v1 is gone. The four product sites also now use the pi-nav navbar (navbar.mjs --only=...), not their old Divi header.
- Recurring trap, hit again here: any new anchor style needs specificity above (0,1,1) to beat
  the theme's `a:-webkit-any-link{text-decoration:underline}`. Scope as `.pi-home a.x`.
- Spans inside an anchor need `display:block` (or a flex-column parent) or they run inline and
  silently ignore vertical margins.

### Verification method that worked
Headless Chrome screenshots of clone vs. live, compared side by side:
`chrome.exe --headless=new --disable-gpu --no-sandbox --user-data-dir=<temp> --virtual-time-budget=20000 --window-size=1440,1700 --screenshot=<abs path> <url>`.
The `--screenshot` path must be absolute and outside the CWD-protected dirs, otherwise it fails
with `Access is denied`.

### Environment notes
- No `wget` on this machine; `curl`, `node` v22.20.0, `python` 3.13 are available.
- `mv` on the OneDrive Desktop path intermittently fails with "Device or resource busy" —
  PowerShell `Rename-Item` works.

## Design system: the four custom components

`spray-guns/index.html` is the design reference for product pages. Everything on it that is not
stock Elementor is exactly four components — so "make page X look like spray-guns" means
porting these, nothing else:

| component | what it is | where it lives |
|---|---|---|
| `pilot-marquee-*` | animated product-nav strip | inline `<style>` + HTML per page |
| `pg-feat*` | 5-column scroll-revealed feature grid | `assets/css/pg-features.css` + `assets/js/pg-features.js` |
| `luboss-*` | sticky horizontal-scroll product showcase | inline `<style>` + HTML + `<script>` per page |
| `pg-tech*` | "Technical Excellence" capability grid + themed carousel | `assets/css/pg-tech.css` + `assets/js/pg-tech.js` |

Status: welding / office / power-tools all have marquee + pg-feat. luboss is on welding (3
slides) and office (2 slides); power-tools has none by design — its products are spec sections
(tech-data tables, PDFs), there is no card block to convert. pg-tech exists on spray-guns only
so far (2026-09-21) — welding/office/airless still carry their own stock-Elementor version of
this same "Technical Excellence" block, unconverted.

### luboss gotchas
- **Hardcoded for 3 slides.** For a different count change five values: section `height`
  (320vh for 3), track `width` (300vw), JS `progress * 200`, JS activeIndex thresholds
  (0.33/0.67), JS `targetProgress` mapping. Office's 2-slide variant uses 220vh / 200vw /
  `* 100` / 0.5 / `idx===0?0:1`.
- **Must sit at div-depth 7.** It uses `position:sticky` + 100vw slides; nested deeper it lands
  inside a boxed flex container and breaks. Measure depth per page — the card block it replaces
  started at depth 8 on welding but 9 on office, so the number of trailing `</div>`s to re-emit
  differs.
- Verify the scroll math at runtime, not by grep: at end of travel the track transform should
  equal -(slides-1) x viewport width, progress bar 100%, last step active.

### Editing these Elementor exports
300KB+ files with inconsistent tabs. **String-replace edits silently fail to match** and look
like they succeeded — this burned a full round here (a page reported "done" while unchanged).
Use line-based splicing (`sed` split into part1/part2/part3 → `cat` → replace), then a
whole-file div-balance check, then an actual browser render. Greps alone are not enough: they
missed a hero image rewritten to a `.webp` path that never existed, and a block never inserted.

Scratch files: use the session scratchpad dir, **not `/tmp`** — `/tmp` writes land somewhere
unexpected on this Windows box (confirmed: files written there were unreadable by `cat`).

### Pre-existing console noise (not a regression)
6x 404 plus an `assets/css/all.css` SRI digest mismatch reproduce identically on the untouched
homepage. Don't chase them when verifying a page.


### Expand OnHover List ("What sits behind the product" section)
Modelled directly on the Framer component `https://framer.com/m/Expand-OnHover-List-LByFXR.js@OBy0vsXNMeZtHbjUoVsi`.
- Stack of hairline-divided rows (top/bottom lines `#e6e6e6`) with a bottom sweep indicator line that expands across on open.
- Typography: `PT Sans Narrow 700` uppercase for numbers (`001`, `002`, `003`, `004` at 40px) and titles (30px), transitioning from close color `#acacac` to open `#0e0e0e`.
- Description: `Inter` 16px line-height 1.55, expanding smoothly via `grid-template-rows: 0fr -> 1fr`.
- Signature image animation: floating illustration card (264x161px) with 3px border, 16px radius, and -5deg tilt, smoothly swooping in from lower left (rotated 66deg, opacity 0) on hover.
- Feathered arrow circular button (40px) that highlights and tilts arrow up-right on hover/open.
- Desktop hover, mobile/tablet accordion click toggle, and keyboard focus accessibility.
- Owned by `tools/home.mjs` + `assets/css/pi-home.css` + `assets/js/pi-home.js`.

### Measuring a Framer reference site (hover states)
Framer hover states are JS variants, so CSS `:hover` cannot be forced and `--dump-dom` only
ever shows the collapsed layout. Drive headless Chrome over the DevTools protocol instead:
launch with `--remote-debugging-port`, open the WS from `/json/list` (Node 22 has a global
`WebSocket`), `Input.dispatchMouseEvent {type:"mouseMoved"}` onto the element, wait out the
transition, then `Runtime.evaluate` `getBoundingClientRect`. `tools`-adjacent probes for this
live in the session scratchpad. This is how the expand-on-hover list was measured exactly.

### Animating row height
`height: auto` is not animatable. Two things that are, used together on the capability list:
`grid-template-rows: 0fr -> 1fr` on a wrapper whose child has `overflow:hidden` (for auto-sized
copy), and an explicit `height: 0 -> Npx` on a fixed-size image wrapper.

### Uneven collapsed bands in a row list
If one name wraps, that row is taller than the rest and the whole stack looks broken.
`white-space: nowrap` on the title plus a container wide enough for the longest name is the fix
(`.pi-cap__t`, list widened to 1100px). Restore `white-space: normal` in the mobile block.

### Capability section artwork
`assets/img/pi-cap-{manufacturing,research,distribution,exports}.svg`, hand-drawn 560x364, warm
cream card + charcoal #23262b + #f58634. Drawn rather than photographed because the asset library
has nothing for Distribution or Exports and no image-generation tool exists here.


### spray-guns: fourth custom component - pg-tech
The design-system table (three components: marquee/pg-feat/luboss) has a fourth now:
`pg-tech` (see `tools/sprayguns-technical.mjs` + `spray-guns/assets/css/pg-tech.css`),
restyling the "Technical Excellence" block - the one section that was still stock
Elementor icon-boxes. Same extraction pattern as `sprayguns-features.mjs`: locate the
original container by element id, `spanOf()` for a balanced-div slice, regex out the
copy/icons/carousel, round-trip the payload as base64 JSON in `data-pg-src` so re-runs
never re-parse Elementor markup. Reuses pg-feat's two-layer scroll reveal
(`[data-pg-js]` + IntersectionObserver, `animation-timeline: view()` on top).

### CSS Grid + JS carousel = feedback loop
A grid item's default `min-width: auto` lets it size to intrinsic content. A JS layout
library (Swiper, Slick, ...) measuring that same box, whose size depends on the
library's own layout, creates a feedback loop - here it produced a 33,553,856px slide
width and a blank carousel. Fix: `min-width: 0` on every grid track and the carousel's
own wrapper, plus `overflow: hidden` on the wrapper as a second guard. Always
sanity-check a relocated/re-parented JS widget's actual computed dimensions over CDP,
not just whether it rendered something.


### Home hero (rebuilt 2026-10-01 to an interior-studio comp)
Framed dark photo, nav floating inside the frame (home only, `body.home .pi-nav:not(.is-stuck)`,
hero `margin-top:-74px`), Italiana display-serif h1 (Google Fonts, Georgia fallback), white
"700+ Authorised dealers" card right, two glass cards bottom (Spray Guns / Manufacturing).
Hero is a grid (cards in row 3, never absolute - absolute cards overlapped the copy on short windows). Card A notch is a CSS mask, so its arrow button must be a sibling (`.pi-hero__slot`) - a mask
clips children. The right-hand card is a 4-card animated deck (`.pi-deck`, `data-depth` 0-3, `DECK` array, logic in pi-home.js; `.is-reset` = transition:none jump to the back). Hero is one viewport tall; all vertical sizes are vh-clamped plus a max-height:780px tightening block - user views at 125% scaling (~1536x730 CSS px), test that size. Nav sticky never engages site-wide (Divi `html,body{overflow-x:hidden}`) - pre-existing.


### spray-guns series pages (evolution-series revamped 2026-10-05)
`tools/sprayguns-series.mjs pages/<page>.html` tags the Divi sections and wires `pg-series.css/js` -
content untouched (text + 200 links verified identical). Divi ships each model TWICE (desktop 3-col +
mobile stacked, hidden per breakpoint), so style both. Product photos are Divi background images with
inline padding and inconsistent framing: only `contain` in a fixed-aspect tile works. Divi's
`.et_pb_row::after` clearfix must stay off for grid cards, so mobile rows need `display:flow-root`.
Sticky series menu changes page height mid-scroll: chip jumps re-settle using the bar's offsetHeight.
Only evolution-series is converted; five sibling series pages share the template.

## Site structure: ONE site (merged 2026-10-05)

The clone used to be five mirrored WordPress sites (pilotindia.com + pilotsprayguns / pilotairless /
pilotwelding / pilotofficeproducts) and 710 pages. It is now one site: 298 html pages, one blog (185
posts), one `pages/`, `category/`, `assets/`. spray-guns/ airless/ welding/ office/ hold ONLY their
`index.html` (section landings). Never again expect `spray-guns/pages/...`, `welding/blog/...` or
`<site>/assets/...` - they are gone. Page content for a product lives in `pages/<name>.html`.

- Tools: `tools/merge-sites.mjs` (plan | --dry-rewrite | --apply; one-shot, guards against re-run),
  `tools/verify-refs.mjs` (strict reference check - trust this, not check.mjs).
- Asset collisions were kept with `-v2`/`-v3` suffixes (e.g. `et-divi-dynamic-7-v2.css`), so a page that
  references one of those is deliberately pointing at its own site's variant.
- Archive pages (category/*, pages/author-*) are GENERATED output of the merge, 6 cards (category) and
  5 (author) per page; to change them regenerate, do not hand-edit each page.
- 19 pages are unreachable by clicking from the home page (WP leftovers: test, a1, home-copy, ...);
  they were deliberately NOT deleted - only agreed duplicates were.
- Footer v2 and the pi-nav navbar are on every page; the product sites no longer have their own header.


### series page look (evolution-series, redesigned 2026-10-06)
Dark showroom matching the home hero: glass cards, Italiana model names, white stage tile per gun with a
figure card read from the spec table, areas-of-application moved under the features by pg-series.js.
Run `node tools/sprayguns-series.mjs pages/<page>.html` (paths relative to pilotindia-clone). Divi traps:
its scripts/scroll fight any custom sticky or anchor scroll - see the persistent memory note.


### series page Framer Stack Scroll Reveal (2026-10-07)
Modelled directly on Framer's `stack-scroll-reveal` component (https://stack-scroll-reveal.framer.ai).
Wide screens turn the nine model cards into one pinned 3D stack. As you scroll, the top card tilts back
(rotateX: 15deg with bottom hinge, originY: 1) and glides smoothly up out of view, while cards waiting beneath
in the stack scale up and rise into place (scale 1 - d*0.075, translateY d*20px, translateZ -d*15px). Cards have
opaque showroom background to prevent text bleed, smooth shadow layering, depth shading, and interactive
model chips in the sticky navigation rail. Plain responsive list on tablets, phones, or reduced motion.
Owned by `assets/js/pg-series.js` + `assets/css/pg-series.css`.

### series page: deck removed, white theme (2026-10-07)
The scroll deck (calendar flip, then Stack Scroll Reveal) was removed at the user's request; models are plain cards on a white theme. Theme is the `--s-*` tokens at the top of pg-series.css. Hero banner stays dark. If a deck is ever wanted again: commits 79b21bf (calendar) and cf6e44b (stack).

### series redesign on all series/product pages (2026-10-07)
`tools/sprayguns-series.mjs` has been run on 16 pages (spray guns, airless, welding, office series pages) - see BUILD_LOG. power-tools (Elementor) is converted by tools/power-tools-series.mjs, which rewrites its model blocks into the Divi desk+phone markup; series name via <body data-pg-series>. New page = add it to the command and run the sweep. paper-shredders only has 4 mobile twins in the original.

## Work done
See `BUILD_LOG.md`.

### Admin dashboard (built 2026-10-07)
- `http://localhost:8080/admin`, code in `admin/`, routed by `serve.mjs`; needs `npm install` (parse5).
- Edits are byte-offset splices (parse5 source locations), so untouched markup stays byte-identical.
  Element ids = document order; a version hash refuses stale saves -> reload the editor after each save.
- Products: desktop copy + phone twin edited together (twin paired by position when counts match).
- Backups in `admin-backups/` (git-ignored). Restore = POST /admin/api/restore {path, stamp}.
- Restart the server after editing `admin/server.mjs` (module is cached); UI files reload on refresh.

### Navbar (2026-10-08)
- Only one navbar exists now: the floating pill (`header.pi-nav.framer-dyn-nav`), styled by `assets/css/pi-nav.css`.
  Any page still holding old `pi-nav__*` markup renders unstyled. `tools/navbar.mjs` SKIPS spray-guns/airless/
  welding/office unless given `--only=spray-guns,airless,welding,office`; run both forms after nav changes.
  Check: `grep -rl 'class="pi-nav"' pilotindia-clone` must return nothing.

### Admin page editor + loading pass (2026-10-08)
- Admin `#/page?path=` = sections | form | live preview (Trinity-style). Server `pageModel` / `sectionAction` in admin/server.mjs;
  field ids = visual-editor element ids; structural ops re-read the page first. Home index.html is generated: edits are lost if tools/home.mjs re-runs.
- USER RULE: never reduce / recompress / resize any image. Speed work = lazy + async decode + idle warm-up (pg-warm.js) + server compression only.
- Headless Chrome here has no GPU: frame rates measured there are pessimistic; do not chase them with will-change/contain (made the carousel worse and clipped shadows).
- Re-run after edits: `node tools/perf-hints.mjs` (idempotent), `node tools/product-chain.mjs`, `node tools/sprayguns-technical.mjs`.

### Spray-guns hero (2026-10-09)
Owned by `tools/product-hero.mjs` (per-page config) + `assets/css/pg-hero-coll.css`; applied to spray-guns, welding, office, airless (2026-10-09). Replaces the Elementor heading widget and `pilot-marquee-section`; cards live inside `#select-series-re`, so pg-hero-fit's `--pg-mq` is 0. Per-page photo via `--pi-hero` (url relative to the CSS file). Thumbnails are `pg-coll-*.jpg` (480px, white bg). 2026-11-13: all five (incl. power-tools) now show client banners pg-banner-<page>.jpg via class pg-banner (see BUILD_LOG); placeholder data-hero-ph removed. Headless screenshots right after load catch the fade-in; wait ~2s.

### About Us (2026-10-12)
Rebuilt by `tools/about-us.mjs` (+ `pi-about.css/js`); original Divi article is gone from the file (in git history). Scroll reveals key off `#pi-about.pa-js`. Never put motion flags on `<html>` - Divi resets its className.

### Contact page (2026-10-14)
Rebuilt by `tools/contact-us.mjs` (+ `pi-contact.css/js`). Enquiry form posts to `/api/enquiry` -> leads storage (file "Enquiry: <topic>", topic/message columns) -> admin Leads. No outgoing email exists on this site. contact-us.html is still the page shell for `tools/products-page.mjs`, keep the block inside one `<article>`.

### Product page (pg-product.js) carries over card content (2026-12-03)
New model page hides the card, so anything living in the card must be moved in explicitly: product video (.pg-video, moved as a node so click-to-play keeps working) and Buy Now / Amazon pills (read from a.pg-buy__btn--buy). Evolution photo galleries: GALLERY map in pg-product.js, files in assets/img/evolution/. Client zip names HVLP-08 / HVLP-08 WC are swapped vs the page names. Local server: `node serve.mjs 8091`.

### Legacy Series photo galleries (2026-12-04)
Same mechanism as Evolution: GALLERY in pg-product.js maps card id -> `/assets/img/legacy/<id>-N.jpg` (3 each; `model-type-68-n` has 6, N then S). After adding photos rerun `python tools/product-crops.py <imgs.json>` (it scans assets/img/{evolution,legacy,products}). Thumb row wraps for 6 photos. Not pushed.

- 2026-12-04: Office trust scene = pg-count.js v19: CV-70 bundle sits in hopper; each note is pulled through, falls into the front pocket, then glides left/right and stops at its corner as the point (band text). Rejected: drop-in, jog, pocket pile + white cards.
- 2026-12-04 v20: note exit = flip down about top edge off the stacker wheels (rotateX 84->0, ease-in, rebound) per reference video rSYjVzjdhMY; then glide left/right.

### Air Brush photo galleries (2026-12-04)
GALLERY row `['airbrush', 2, [ab-10, ab-10-pro, ab-12, ab-12-pro, ab-15, ab-15-pro, ab-16-pro]]`, files assets/img/airbrush/<id>-1..2.jpg (unchanged). Client zip also had a group shot (AB 10,12,15) - unused. Not pushed.
- 2026-12-04 v22: after swing-down, note tips forward face-down onto pocket front edges (EDGE 530, TIP 118, .is-back hides band), then slides off, flips up, goes left/right.
- 2026-12-04 v23: exit = one smooth flow (swing down, lean 38deg on front edge, curved glide left/right). Face-down tip rejected.

### Electric spray gun galleries (2026-12-04)
GALLERY row `['electric', 2, ['e-88','tex-90']]`, assets/img/electric/. E-22 photo, E-88/TEX-90 mp4s unused. ASG-25 and GM500 (zips in Downloads) have no site page; user said wait for specs, not built.

### Service gun galleries (2026-12-04)
assets/img/service/<id>-N.jpg (ag-03, ag-16, fg-03, fg-17, pcg-01, og-03 x3; ubg-03, sbg-03-g, sbg-03-s x2). Zip's 9 mp4s unused. Local server rate-limits rapid headless loads (429): space out audit runs.

### Pressure feed tank gallery (2026-12-04)
One model card `model-pressure-feed-tanks`, photos in assets/img/tanks/. Downloads zip names get reused (OneDrive_2026-12-04.zip changed content): list a zip before assuming.
- 2026-12-04: TYPE 59 N product hero only: Features replace figure tiles + chips, buttons once (hero). Flag LEAN (seg===type-59-n) in pg-product.js; widen to roll out.

### Airless Electric + Pneumatic galleries (2026-12-04)
One card each (model-electric-airless 6 photos, model-pneumatic-airless 3), folders assets/img/{electric,pneumatic}-airless/. Photos are 3648x5472 grey-backdrop studio shots (5-7 MB): product-crops.py studio_box() handles folders ending -airless; hero fetchpriority high, thumbs low. Pages model-electric-airless etc. only exist on electric-series / pneumatic-series.
- 2026-12-04: 59 N hero polish (.pgp--lean): flat 500px photo card, 2x2 feature tiles. Technical-data options proposed to user (awaiting choice).

### Electro hydraulic gallery (2026-12-04)
Folder assets/img/electro-hydraulic-airless/ (3 photos). Page has two cards (model-electro-hydraulic and -copy); copy shares the original's list via GALLERY alias, no duplicate files. Zip spells PEH3034, page says PEH3043 (unresolved).
- 2026-12-04: 59 N order = hero: buttons + areas; main: features tiles, video; spec panel right (no buttons).
- 2026-12-04: 59 N area cards = photo-fill boxes 84px, names below, aligned to thumbs (hero align-items:end, txt margin-bottom -23px).
- 2026-12-04: Amazon line under Buy Now (.pgp-buywrap) on ALL product pages (js v26, css v25). Rest of 59 N layout still 59 N only.

### About Us factory cards (2026-12-04)
Three cards same height via pi-about.css block at the 3-column rule (clamp 260-340px, object-fit cover). Captions short. Edit tools/about-us.mjs and the built page together (the generator writes pages/about-us.html).

### About Us story copy (2026-12-04)
"Our story" is one short paragraph now (user asked for less text). Keep About Us edits in tools/about-us.mjs and the built page in step.

### About Us story spacing (2026-12-04)
.pa-story padding clamp(32-56px) top / clamp(24-40px) bottom; body padding-top 23px aligns paragraph with headline top at >=861px.
- 2026-12-04: 59 N layout is now ALL product pages (LEAN=true, js v28 css v27); solo-body fallbacks for no-spec / no-feature models. Undo: LEAN = seg===type-59-n.

### About Us container width (2026-12-04)
.pa-wrap and .pa-net .pa-wrap now full width minus clamp(32px,4vw,64px) gutter (no 1240px cap). User asked to remove empty left/right space.
- 2026-12-04: grouped Technical Data cards built on 59 N only (GROUPED flag); awaiting user OK to roll out. Regex backslashes lost via heredoc -> verify file text.

### Studio photo fill (2026-12-04)
Airless studio photos (-airless folders) have a grey backdrop. Crop = luminance < 205 product bounds; CSS .pgp-studio img brightens the photo so the backdrop blends into the card. Do not replace with white-backdrop logic.

## Power Tools gallery (2026-12-04)
- 9 images in assets/img/powertools/ (hg-25, bl-25, bl-26vs x3); GALLERY entry in pg-product.js; CROPS regen trick: feed tools/product-crops.py a JSON of current CROPS keys so existing crops are preserved.
- Power-tools model pages show .pgp below the hub landing sections (y~5981) - open issue, not fixed.
- Zip videos (mp4, 50-59 MB) not added.

## Welding gallery (2026-12-04)
- assets/img/welding/: gct-07 x3, gt-18-detachable x2, premium+standard torch cards x4 each (GTD 1-2, GTS 3-4), regulators x2 each (oxygen = single-stage-regulator, acetylene = -2). FBA-25 photos + videos unused (no card).

### Paper shredder galleries (2026-12-04)
- 9 shredder models have photos in assets/img/shredders/ (from OneDrive_2_12-4-2026.zip). Zip folder PILOT-16SC = pilot-16, PILOT-26SC = pilot-26, PILOT-35SC = pilot-8211-35 (confirm with user).
- Zip folders PILOT-08CC, PILOT-25CC, PILOT-31SC have no card on the site: not added.
- Photo duplicates kept as supplied: 22-cc / 26 (7 shared), 16-cc / 16 (5 shared).

### Technical data tables (2026-12-04)
- tablesOf() in pg-product.js renders every multi-column table (not 2-col spec) as .pgp-mx, header row if labelled or first cell blank. Replaces matrixOf(). Not on electric-airless (its spec is the aside).

### Area label overlap (2026-12-04)
- Hero area labels sit absolute under their tile; verified no overlaps on 10 pages at 1440 and 390. Fix lives in pg-product.css .pgp--lean .pgp-heroareas .pgp-areas li span.

## Currency gallery (2026-12-04)
- assets/img/currency/c-10-uv-mg-1..7.jpg wired via GALLERY. C-50 UV MG photos (3) unused: no card. CBF-30, CBT-30, CV-70, PILOT-2101 still have no new photos.

## Office note scene v25 (2026-12-04)
- Tags are separate labels above landed notes; notes show full image (per-note aspect); slight lean 16 + K=8 strip curl. Revert: backups/pg-count-v23-before-tags-2026-12-04.js + css v14.

### Preloader pace (2026-12-04)
- WRITE is 2.8 s now (was 3.6 s). Tag is pi-preload.js?v=9 in serve.mjs.
- Headless Chrome here does not fire requestAnimationFrame (even on the plain home page), so preloader frame timing cannot be measured with Playwright. Check smoothness in a real browser.

- Office scene v26: tags are attached tabs moving with their note (see memory note-counting-scene).

### About Us globe glow + goal (2026-12-04)
- Globe halo alpha .05 in pi-globe.js. Goal copy is one short paragraph; edit it in tools/about-us.mjs and rerun the generator (V=30). No python on this machine: use node for scripted edits.
- Product audit 2026-12-04: see product-pages-audit-2026-12-04.md; fixes listed in BUILD_LOG.

## 2026-12-04 Home industries scroll line + console errors
- Section 6 = one pinned line moved by scroll; glitch/spray/shred text effects; site palette only; no product images in effects (user rule).
- Generator not byte-idempotent: splice section 6 only into index.html.
- Console fixes: tools/fix-bv-font-lazyload.mjs (index.html loaded as CSS on 45 pages), swiper-min.js was an HTML page (now empty), tools/fix-fa-integrity.mjs (all.css stale integrity, 224 pages).

### Product hero gap + round area tiles (2026-12-04)
- Desktop hero text is vertically centred (not end-aligned) and thumbnails are one row; the 300px gap above the title on pages with many photos is gone.
- Round area tiles: pg-product.js ROUNDIMG regex -> .pgp-areas--round (15 pages: counters, sorter, shredders). Add new circular icon names to that regex.
- Local server rate-limits bursts of Playwright loads (timeouts); space them out, use the Browser pane for single checks. Another chat edits the same tree (pi-home, pg-count, pi-nav): git status shows files you did not touch.

- 2026-12-07: Home industries scroll line = short rounded navy strip pinned mid-viewport (section transparent, pin navy). Theme forces navy with !important, override needs `html body .pi-ind.pi-ind--fx`. See BUILD_LOG.

- 2026-12-07: Strip reverted. CLS fixes on home (cap list min-height + is-touched, shot translate, scramble width pin). Use tools/perf-cls.mjs / cls-sources.mjs to re-check. Not committed.

- 2026-12-07: Product photo fill: card size fixed; FILL photos = cover, or whole photo over blurred copy (.pgp-bd) if shape mismatch big. Never change card aspect per photo (user rejected). Cut-out padding 14px. pg-product.js v42 / css v43.
- 2026-12-07: Product photo fill UNDONE (user: wanted only the shared section, not all pages). Restored pg-product js v41 / css v42. Ask which pages before redoing.
- 2026-12-07: power-tools hub cards now link /power-tools/<slug> (not #model-*; those sections are display:none). Patched rebuild-power-tools.mjs too.
- 2026-12-07: Application tile images are inherently soft (400px, ~100px detail, same on live site). Only display-only sharpen (#pgpSharp) added; real fix needs higher-res originals from client.

### Photo column on breadcrumb line (2026-12-07)
- Desktop product pages: .pgp-hero__pic has margin-top:-50px (crumb height + margin); change it if the crumb size changes. Features and the spec panel stay level because both are top-aligned in .pgp-body.
- 2026-12-07: area tiles: AREA_HD map in pg-product.js swaps 8 thumbnails for full-size originals. Remaining ~60 soft tiles need AI upscale (Real-ESRGAN exe run was blocked by permissions; user must allow) or client originals.

### Industries spray drips (2026-12-07)
- Drips are NOT in markup for the spray word: pi-home.js buildDrips() measures glyph ink on a canvas and writes .fx-dr elements into .fx-spray__drips after fonts load. Pill drips are static markup (.fx-dr with --x/--len/--w/--d). Shared CSS component .fx-dr (flare ::before, stem <b>, bead ::after, --p 0..1).
- tools/home.mjs cannot be run for a splice (reads the whole blog tree, 2 min+); patch the section-6 block in index.html directly.
- Preloader is now fast (2.7 s) and pauses the hero intro until html.pi-pl-go; serve.mjs tag ?v=10.
- 2026-12-07: Area tiles: 62 soft photos AI-upscaled to assets/img/hd/*.jpg (Real-ESRGAN via torch CPU; run in small tiles, needs free RAM). pg-product.js v44 AREA_AI maps to them.
- 2026-12-08: Office catalogue December 2026 added: QR page 'Other catalogues' + all office-page Download Catalogue buttons (per-model PDFs replaced, kept gated). tools/office-catalogue-dec.mjs. Uncommitted.
- 2026-12-08: Home industries band unpinned (pi-home.js PIN=false -> wrapped layout; mobile font fit in css). Flip PIN to true to restore the sideways pin. Uncommitted.
- 2026-12-08: TYPE 59 N grouped Technical Data cards trial switched off (GROUPED=false in pg-product.js); page matches all others. pg-product.js v45.
- 2026-12-08: Home industries band = pinned slide again (option B), RATE 5 = half as long. The unpinned/PIN=false variant and one-by-one reveal were discarded. Uncommitted.
- 2026-12-08: 'Sculpture finishing' piece = spray-fan tag (CSS only, pi-home.css v43).
- 2026-12-08: 'Sculpture finishing' spray-fan redesign UNDONE (user disliked); original dashed stencil back.
- 2026-12-08: area labels read <br> as a space (areasOf in pg-product.js v46); fixed glued 'ReligiousEstablishments' on currency-sorters.
- 2026-12-08: Office trust scene now uses the FRONT-view C-10 photo (c10-front-counter.jpg + c10-front-mask.png mask in pg-count.css). pg-count.js v33 / css v17. Old CV-70 tilt constants in backups/pg-count-before-front-view-2026-12-08.js.
- 2026-12-08: counted note now falls level (no right tilt/warp), symmetric bow; RIGHT_UP=0, pg-count.js v34.
- 2026-12-08: trust scene on all collection pages = pg-trust.js/css (data-pg-trust=spray|airless|weld|power), replaces aside.pg-why__trust on spray-guns, airless, welding, power-tools. Office stays on pg-count.js. Multiply blend needs the canvas bg painted (#f7f5f1) because the transformed canvas isolates blending.
- 2026-12-08: CORRECTION: trust scene on spray-guns/airless/welding/power-tools is the SAME note counter as /office (data-pg-count, pg-count.js v35); pg-trust variant deleted. User wants one consistent scene, not per-collection variants.
- 2026-12-09: footer text gold on all pages (pi-footer2.css v4); home blog section = white bg kept, navy + gold TEXT only (pi-home.css v47). User rejects background changes when asked for font colours.
- 2026-12-09: Home cap list blank space fixed (reserveCapH measured with row 1 still open; now measured as touched). 683->538 px. pi-home.js v26.
- 2026-12-09: AUDIT done (see BUILD_LOG): catalogue gate bypass via // and /./ paths fixed in serve.mjs; sitemap origin uses SITE_URL; external pilotsprayguns.com refs removed; pg-chain phone height reserved (v9); /blogs phone bar stacked (pi-blogs.css v6). Uncommitted.
- 2026-12-10: Jetpack stats.wp.com neutralised on 188 pages (data: src in delayed-script JSON); phone tap targets 44px via media-query CSS (footer v5, pg-chain v10, pi-home v49). /office,/welding still hit sister domains pilotofficeproducts.com/pilotwelding.com. Uncommitted.
- 2026-12-10: WordPress/sister-domain refs stripped site-wide (elementor urls same-origin, generators, speculationrules, linker, _stq, gravatar, wp-content strings, admin-bar CSS). Test hazard: rapid page loads trigger 429 rate limit in security.mjs; wait ~60s. Uncommitted.
- 2026-12-10: security round 2 done (secrets.mjs random keys, logout revocation, admin loopback-only without password, Host sanitising, *.md blocked, comment forms removed). On deploy: set SITE_URL; existing admin/catalogue cookies reset once. data/secrets.json is git-ignored (data/).

- 2026-12-11: Collection hero banners (spray-guns, airless, welding, office, power-tools) now FIT the visible hero height (background-size auto var(--vis), right-anchored, left-edge fade) instead of cover, so the product foot is no longer cropped on short/wide windows. pg-hero-coll.css v28; phones unchanged. Backup: backups/pg-hero-coll-before-banner-fit-2026-12-11.css. Uncommitted.
- 2026-12-11: Product Spec tile-card mock-ups (3 options) in mockups/product-spec/; no site change yet, waiting for the user's pick. Spec rows: HVLP 06 has 10 (Code, Cup, Gun distance, Nozzle, Pressure, Air, Material output, Pattern, Compressor, Weight); live markup is aside.pgp-spec in pg-product.js.

- 2026-12-11: /power-tools/<model> (hg-25, bl-25, bl-26vs) no longer shows the note-counter "Why professionals trust Pilot" scene: body.pg-view-model section.pg-count hidden in pg-product.css v47 (pages/power-tools.html). Only power-tools shares one html between landing and models; the other 4 collection pages have separate model pages. Note: pg-product.js has ~105 uncommitted lines from another session. Uncommitted.
- 2026-12-11: product pages use .pgp-td (Technical Data icon-tile card, fieldset/legend notch) + .pgp-fe (Features cards); DUO icon set + specKey/featKey live in pg-product.js (v52, css v48). Matrix-table products keep tables. Option 1 mock-up was chosen; user dislikes generic/copied icons.
- 2026-12-11: Higgsfield image generation is connected (credits on user account). Office 'areas of application' icons -> realistic photos in assets/img/areas/ via AREA_GEN in pg-product.js (v55). User rejects glossy/AI-looking images: prompt for DSLR, natural light, muted colours, film grain.
- 2026-12-14: office + welding pg-chain carousels use user-supplied photos (assets/img/office-carousel-*.webp, welding-carousel-*.webp); slide data is base64 in data-pg-src AND img tags, update both. Watermark removal recipe: cv2 exemplar fill + seamlessClone (textured), Telea (edges); keep lossless.
- 2026-12-14: welding carousel uses data-fit="fill" (cover, no letterbox, 4:5 on phones); pg-chain.css v13. Phone dot tap-area border trick needs background-clip:padding-box !important + border-radius 12px/22px or dots look like blobs/squares.
- 2026-12-14: spray-guns carousel now spray-carousel-*.webp, data-fit=fill (all 3 pg-chain pages the user has supplied photos for: office, welding, spray-guns; airless + power-tools untouched). Watermark: dark/smooth corners -> Telea + grain; do not use exemplar fill on near-black.
- 2026-12-16: trust-scene notes = RBI Rs 50/100/200/500 with SPECIMEN overprint kept on purpose (user wanted it gone; declined, offered to use user-supplied licensed images). Notes list lives in pg-count.js (NOTES/ASP).

- 2026-12-16: spray-guns landing hero (only /spray-guns/) plays assets/media/pilot-spray-gun-hero.mp4 (user 14.mp4, remuxed, no audio, 5.8MB) as a muted autoplay loop instead of the banner photo: <div class="pg-herofilm"> in spray-guns/index.html + .pg-banner--film rules at the end of pg-hero-coll.css (v32). Film fitted to --vis height, right-anchored, left/bottom fade. tools/product-hero.mjs regenerates this hero and would drop it. NOTE pg-hero-coll.css has a pre-existing stray } near line 246 that swallows the next rule (a sacrificial rule precedes the new block). Product-page version of the video was tried and REVERTED (user wanted the collection hero only). Uncommitted.

- 2026-12-16: hero film now spans the FULL hero width (object-fit cover, object-position 50% 78%, left dark gradient for the text); was a right-anchored fitted box with black beside it. pg-hero-coll.css v34. Wide heroes crop the film top/bottom, so the gun top is cut at moments of the camera move.

- 2026-12-16: spray-guns hero film = TWO copies of the same video: blurred/darkened full-width .pg-herofilm__bg + sharp .pg-herofilm__fg fitted to --vis height, right-anchored, left edge feathered (mask). Whole gun always visible, no black bands, motion untouched. Theme rule .elementor video {width:100
- 2026-12-16: spray-guns hero film = TWO copies of the same video: blurred/darkened full-width .pg-herofilm__bg + sharp .pg-herofilm__fg fitted to --vis height, right-anchored, left edge feathered (mask). Whole gun always visible, no black bands, motion untouched. Theme rule `.elementor video {width:100%;max-width:100%}` needs selector `video.pg-herofilm__x` to win. pg-hero-coll.css v38. Backups: backups/*-before-film-blurfill-2026-12-16.*. Uncommitted.

- 2026-12-16: hero film v3 (final): NO blur. Desktop plays assets/media/pilot-spray-gun-hero-wide.mp4 (3456x1080, ffmpeg: 3 tiles of the video's own left 512px strip, mirrored alternately, hstacked left of the video; crf17, 4.8MB) object-fit cover, object-position right; phones use the original 16:9 mp4. Source picked by inline script in spray-guns/index.html (data-wide/data-narrow). pg-hero-coll.css v39. Rebuild command is in BUILD_LOG.

- 2026-12-16: hero film v4 (FINAL, user-chosen): single 16:9 video fitted to --vis height, right-anchored, left edge eased mask-fade into black (no blur, no mirror). Wide/mirrored mp4 + poster deleted. pg-hero-coll.css v40. Backups: backups/*-before-blackfade-2026-12-16.*. Uncommitted.

- 2026-12-16: hero film fade tightened: black fade runs 0-30% of the video width (was 0-55%) so the gun and everything right of it is at full brightness. pg-hero-coll.css v41.

- 2026-12-16: hero film black fade moved from mask-image on the <video> to an ::after OVERLAY gradient (stops use calc(100% - W + W*p), W = --vis*1.7778) — mask on video may be ignored by GPU video paths (user saw no change after load). pg-hero-coll.css v42. If user still sees old look: hard refresh (Ctrl+F5).

- 2026-12-16: About Us hero film: pages/about-us.html .pa-hero--film + .pa-hero__film video (reuses assets/media/pilot-spray-gun-hero.mp4), full-bleed cover, NO blur/shade (text-shadow only); .pa-hero__bg + ::after hidden. pi-about.js: hero copy + tray revealed 500ms after script start (reveal() helper), rest still IO-driven. pi-about.css v37, js v31. Backups backups/*before-hero-film-2026-12-16*. Uncommitted.

- 2026-12-16: spray-guns hero film now starts at the nav Products badge (48.5% of width): --wv = max(vis*1.7778, 51.5%) video width, object-position 50% 100%, overlay fade runs from video-left to 48.5%. pg-hero-coll.css v44. About hero film switched to Downloads/3.mp4 (14.6s factory walkthrough, crf20, no audio -> assets/media/pilot-about-hero.mp4 13.7MB) because Downloads/14.mp4 is byte-identical to the spray-guns video; light left shade added for legibility. pi-about.css v39.

- 2026-12-16: spray-guns fade v2: solid black to 46% of width (Products badge left edge), then eased over 0.34*--wv (soft, no line); --wv min 56%. pg-hero-coll.css v45. A short steep fade looked like a hard line to the user.
- 2026-12-17: responsive audit done (see BUILD_LOG): hero gate in pg-hero-coll.css v46, blog LCP/CLS fix in cls-fixes.mjs (inline !important width/ratio on the cover), hero title is h1 on collection pages, personal gmail removed from 94 posts. Slow-device CLS test = CDP CPU x4 + network 1.6 Mbps/150 ms. Open question for user: small thumbnail copies for 3-7 MB gallery photos (conflicts with never-reduce-images).
- 2026-12-17: office model pages have a 'View description' dropdown (OFFICE_DESC in pg-product.js, keyed by model slug). User prefers clean/minimal, no glow. Catalogue sheet counts differ from site for 22 CC/26/35 - unresolved.

- 2026-12-18: footer credit line + Privacy/Terms links back to their ORIGINAL grey colours (gold rule from 2026-12-09 removed from pi-footer2.css; tag v5->v6 on 278 pages). Backup backups/pi-footer2-before-gold-revert-2026-12-18.css. The gold was pushed in commit 433d6c2, so a new commit is needed for production.

- 2026-12-18: footer = black/orange/white again. The navy came from the "secondary palette PREVIEW" block in theme/theme.css (.pi-f2{background:var(--pi-navy)}), removed that one line (other navy/charcoal/gold bands in that block untouched). Gold footer text rule also removed from pi-footer2.css (tap-target rules kept). theme.css has no ?v= — hard refresh. Backups: backups/theme-before-footer-black-2026-12-18.css, pi-footer2-before-gold-revert-2026-12-18.css.
- 2026-12-18: 'View description' dropdown now on all catalogue-backed product pages: MODEL_DESC in pg-product.js (office from Office catalogue; rest from assets/media/pilot-india-catalogue-october-2026.pdf). Missing from catalogue: AG-16, Gas Torches Premium, airless series (names only), duplicate 'electro-hydraulic-copy'.

- 2026-12-18: home industries pinned band moved ~48px lower: topOff in pi-home.js measure() = centre + min(48, 5.5vh) (clears the nav pill). pi-home.js v27 on index.html. Backup backups/pi-home-js-before-ind-down-2026-12-18.js. Uncommitted.

- 2026-12-18: home phone/tablet pass (360/390/768/1024 audited, no horizontal overflow anywhere). Fixes appended to end of pi-home.css (v50): hero padding-top 86 (<=960), about lead photo no 44px right pad on phones, two supporting photos share row height, capability list shot-wrap height:auto in the no-hover block (open row's picture spilled over the next row; .pi-cap.is-open .pi-cap__shot-wrap beat the block by specificity). pi-footer2.css v7 (278 pages): contact card full width 561-900. Capture traps: element screenshots right after scrolling catch the cap list mid-animation (wait 6s); fixed nav pill shows in element shots. Backups backups/*-before-responsive-2026-12-18.*.

- 2026-12-18: industries band, "push down at start": the earlier topOff tweak only changed the pinned position, invisible at the moment the blue section arrives (band sat flush at the top). Now the section has padding-top = max(topOff,64px) (set in pi-home.js measure(); height + progress formula include padTop), so blue air shows above the band on arrival. pi-home.js v28. Short windows (devtools docked, ~410px high) get only 64px. Backup backups/pi-home-js-before-ind-pad-2026-12-18.js.

- 2026-12-18: home About section revamped (index.html .pi-about--c, pi-home.css v52): centred eyebrow + h2 + 2-sentence lead, 3 photos in a row (4:3 cover, pill captions, hover lift), one centred button; 1 col <=760. Old two-paragraph copy, quote and lead/below-figure CSS left in pi-home.css unused. Backups backups/index-before-about-revamp-2026-12-18.html. tools/home.mjs still has the old about markup (do not regenerate).
- 2026-12-18: gap between product range and About cut (#products bottom 40px, about top 64px; pi-home.css v53).
- 2026-12-18: home About photos replaced by 3 looping muted videos (Downloads 1/25/28.mp4 -> assets/media/pilot-about-{1,2,3}.mp4, 720p crf24, ~1.5-2.7MB each, posters in assets/img). Inline script plays only when in view; reduced-motion shows poster. Captions I wrote: On the assembly floor / Packed for dispatch / Hand finishing. Note: pilot-about-hero.mp4 is the About-Us page hero, different file. Photos no longer used on home (files kept). pi-home.css v54. Backup backups/index-before-about-videos-2026-12-18.html.
- 2026-12-18: About videos reordered: Hand finishing, On the assembly floor, Packed for dispatch (pi-home.css tag v55).
- 2026-12-18: About intro now 2 lines (lead max 760px), photo/video row side margin 3vw (max 48px) instead of ~100px; pi-home.css v56.
- 2026-12-18: home capability list ("What sits behind the product") is a CLOSED accordion on phones/touch (max-width 760 or hover:none): all 4 closed, tap row or arrow opens it and closes the other, tap again closes. JS flag capTouch in pi-home.js (v29) disables auto-open, hover, focus, outside-click close and reserved min-height; CSS block at end of pi-home.css (v57) uses only .is-open (hover sticks on touch). Desktop hover behaviour untouched. Backups backups/pi-home-*-before-cap-accordion-2026-12-18.*. Tested 390 + 768 touch.
- 2026-12-18: home product range (.pi-exp) on phones/touch/<=900px is a vertical accordion: closed 112px strips (photo middle band via cqw margin, scrim, name + orange +), first tap opens the full card (open height measured by JS, pi-home.js v30 IIFE before hero deck), tap on open card follows the link. Gated by [data-pi-js]; desktop row untouched. pi-home.css v58. Backups backups/*-before-exp-accordion-2026-12-18.*. Tested 390+768.
- 2026-12-18: product range accordion revised: card tap NEVER navigates (document capture click handler in pi-home.js v32); tap opens/closes, only the orange 'View range ->' pill (.pi-exp__go) on an open card follows the link. Open height measured with img margin forced to 0 + no transitions (half-run animation had shortened it by ~40px). pi-home.css v59.
- 2026-12-18: product range mobile OPEN card now = desktop open look (full-bleed photo cover, desktop scrim, body overlaid bottom, plain orange 'View range ->' text link as the only navigation). Open height CSS-only: clamp(380px,112vw,460px); JS no longer measures (pi-home.js v33, css v60). NOTE: localhost:8080 was down mid-session; I restarted it with 'node serve.mjs' (background) from project root.
- 2026-12-18: pushed 957e0e1 to main (298 files: all tracked changes except backups/, plus 6 new about-video assets). Left uncommitted on purpose: mockups/, untracked + modified backups/, tools/zz-*.  Railway deploys from main.
- 2026-12-22: spray gun loop video built = assets/media/pilot-spray-guns-loop.mp4 (10 clips, whip-pan transitions, seamless loop, silent, 25.8 MB); tools/spray-gun-loop.py rebuilds it. Not on a page yet. User wants transitions 'nearly perfect, no visual errors'.
- 2026-12-22: Products page hero now plays assets/media/pilot-spray-guns-loop.mp4 (v2: equal holds + equal 12-frame whip transitions, clip 11 replaces 16). Uncommitted: new mp4 + poster jpg must be explicitly git-added. User earlier said NOT to put it on the spray-guns page hero.
- 2026-12-22: Products hero = glass card (.pp-glass) over blurred product-free plate (assets/img/pp-hero-glass-bg.jpg) + loop film; stacked layout <=1360px. Video-edge fade uses container-type:size + --wv (cqh*16/9); a % mask caused a hard seam at 1920.
- 2026-12-22: user rejects added UI the did not ask for (glass card on Products hero) - change only what is requested. Loop video v3 = 18-frame smootherstep transitions; tools/spray-gun-loop.py rebuilds (args: out.mp4 srcfolder).
- 2026-12-22: FAQs on 9 pages come from tools/set-page-faq.py (client text lives in that file; rerun to change). Needs <html data-pi-acc> head script and .pi-faq--keep (model view hides #faq otherwise). Pages not covered: spray-guns, airless, welding landing, blogs.
- 2026-12-22: all FAQ text now in tools/faq-text.txt (13 pages added). Home FAQ must sit before </main> (inside the insights card it is hidden by pi-reveal). Client-text edits: railwayss->railways, aso->also.
- 2026-12-22: product FAQs come from the SEO worksheet (Drive id 1BCVXYKHjOxk6oClMjKSTP1gcfg9sRGU3; Sheets connector cannot open it). tools/product-faq-sheet.json + tools/set-model-faq.py. Model FAQ = pi-faq--model block per card, shown in model view only. 16 rows held (shared or missing cards): see BUILD_LOG 2026-12-22.
- 2026-12-22 client rule: FAQ items start closed on every page. Model-page Technical Data table = .pgp-mx in pg-product.css (built by pg-product.js); pg-series tables are hidden there.
- 2026-12-23 catalogue forms have optional Interested-in / Product checkboxes; picks saved in lead message (leads.mjs lists allowed values).
- 2026-12-23 catalogue form Interested-in / Product are multi-select dropdowns (.pi-lead__dd), not flat checkboxes (user asked).
- 2026-12-23 preloader = logo-reveal video (pi-preload.js + assets/media/pilot-logo-reveal.mp4); replaces TEX-90 gun. Server has no byte ranges, so the film is fetched as a blob.
- 2026-12-23 catalogue form Interested-in and Product are MANDATORY (client); enforced in pi-lead.js, catalogue-page.mjs, leads.mjs handleLeadPost.
- 2026-12-23 blog cards follow cover ratio (1.45-1.85); outside that keep 16:10 with blurred fill. Live blogs.html can be a DB row, so fix in JS, not html.
- 2026-12-30 form "Product" ticks = catalogues to download (map CATS in pi-lead.js; labels also in catalogue-page.mjs and leads.mjs PRODUCTS).
