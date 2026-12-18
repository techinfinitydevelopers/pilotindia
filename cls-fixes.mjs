// Layout-stability (CLS) fixes applied to pages as they are served (2026-11-30). serve.mjs runs every HTML page through these.
//
// 1) Blog post header, built on the server.
//    pi-post.js used to add the breadcrumb (Blog / category) above the title and the "author . date . N min read" line under it
//    after the page had painted, which pushed the title and the featured image down (CLS 0.05-0.11 on every post). The same two
//    elements are now written into the HTML as it is served, from the post's own p.post-meta and text, so they are there at
//    first paint. pi-post.js skips its own copy when .bp-meta is already in the header.
// 2) Blog post featured image box.
//    The featured image starts as a lazy-load SVG placeholder with no size of its own; depending on when that decodes, its box
//    was 0 or ~480px tall at first paint (intermittent CLS 0.1-0.16). Its own width/height attributes now fix the box: as wide
//    as the column allows, up to its real width, with its real aspect ratio, before and after the real picture loads.
// 3) Series pages (pg-series.js) pick their view before first paint.
//    A series page used to paint its first model card and then switch to the gallery (or to one model), hiding sections that had
//    already been drawn (CLS 0.09-0.12). A tiny script right after <body> now sets the view class first: one model when the
//    address ends in a model of this page (/<series>/<model>), the gallery otherwise. pg-series.js confirms or corrects it in
//    the same task and adds pg-view-ready; until then #main-content keeps at least a screen of height (pg-series.css), so the
//    footer is not drawn up the page and then pushed down. If the script never confirms, the class is removed after 6 s.

const META_RE = /<p class="post-meta">([\s\S]*?)<\/p>/;

function wordsIn(html) {
  const s = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&[a-z#0-9]+;/gi, 'x');
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}

export function withPostHeader(html) {
  if (!/<body[^>]*\bsingle-post\b/.test(html) || html.includes('class="bp-meta"')) return html;
  const h1 = html.match(/<h1 class="entry-title">[\s\S]*?<\/h1>/);
  const meta = html.match(META_RE);
  if (!h1 || !meta || meta.index < h1.index) return withFeaturedBox(html);
  const m = meta[1];
  const author = m.match(/<span class="author[^"]*">\s*(<a [^>]*>([\s\S]*?)<\/a>|([^<]+))\s*<\/span>/);
  const date = m.match(/<span class="published">([\s\S]*?)<\/span>/);
  const cats = [...m.matchAll(/<a href="([^"]+)"[^>]*rel="[^"]*\b(?:category|tag)\b[^"]*"[^>]*>([\s\S]*?)<\/a>/g)];

  // the post's text, for the reading time: from the entry content to the end of the article
  const ec = html.indexOf('<div class="entry-content">'), end = html.indexOf('</article>', ec);
  const words = ec > 0 ? wordsIn(html.slice(ec, end > ec ? end : undefined)) : 0;
  const mins = Math.max(1, Math.round(words / 220));

  let crumb = '<nav class="bp-crumb" aria-label="Breadcrumb"><a href="/blogs">Blog</a>';
  for (const c of cats) crumb += '<span class="bp-crumb__sep"></span><a href="' + c[1] + '" class="bp-pill">' + c[2].trim() + '</a>';
  crumb += '</nav>';

  let line = '<div class="bp-meta">';
  if (author) {
    const name = (author[2] != null ? author[2] : author[3] || '').replace(/<[^>]+>/g, '').trim();
    const letter = (name[0] || 'P').toUpperCase();
    line += '<span class="bp-meta__who"><span class="bp-meta__av" aria-hidden="true">' + letter + '</span>' + (author[2] != null ? author[1] : '<span>' + name + '</span>') + '</span>';
  }
  if (date) line += '<span class="bp-meta__dot" aria-hidden="true"></span><span>' + date[1].trim() + '</span>';
  line += '<span class="bp-meta__dot" aria-hidden="true"></span><span>' + mins + ' min read</span></div>';

  return withFeaturedBox(html.slice(0, h1.index) + crumb + h1[0] + line + html.slice(h1.index + h1[0].length));
}

function withFeaturedBox(html) {
  const w0 = html.indexOf('<div class="et_post_meta_wrapper">');
  const m0 = w0 < 0 ? -1 : html.indexOf('<p class="post-meta">', w0);
  if (m0 < 0) return html;
  const close = html.indexOf('</div>', m0);
  const re = /<img\b[^>]*>/g; re.lastIndex = m0;
  const im = re.exec(html);
  if (!im || (close > 0 && im.index > close) || /\sstyle=/.test(im[0])) return html;
  const w = (im[0].match(/\swidth="(\d+)"/) || [])[1], h = (im[0].match(/\sheight="(\d+)"/) || [])[1];
  if (!w || !h) return html;
  const tag = im[0].replace(/^<img\b/, '<img style="width:100% !important;max-width:' + w + 'px !important;height:auto !important;aspect-ratio:' + w + ' / ' + h + ' !important;object-fit:cover"');
  // (!important on width / max-width / height / aspect-ratio: pi-post.css forces width:auto and aspect-ratio:auto with !important, and an image with no data yet then has NO width, so
  // its box was 0 px tall until the first bytes arrived and the article jumped down by the picture's height on slow connections.)
  // 2026-12-16: this picture is the page's largest paint (LCP), but the mirror writes it as a placeholder that a lazy-load script swaps in
  // after the page has loaded (2.7-3.5 s on tablet / desktop). Write the real src / srcset (the 480 px file the phone needs already exists)
  // and mark it high priority, so the browser fetches it with the HTML.
  let tag2 = tag;
  const ds = (tag2.match(/\sbv-data-src="([^"]+)"/) || [])[1], dss = (tag2.match(/\sbv-data-srcset="([^"]+)"/) || [])[1];
  if (ds) {
    tag2 = tag2.replace(/\sbv-data-srcset="[^"]*"/, '').replace(/\sbv-data-src="[^"]*"/, '').replace(/\ssrc="[^"]*"/, ' src="' + ds + '"')
      .replace(/\sclass="([^"]*)"/, (m, c) => { const k = c.split(/\s+/).filter(x => x && !/^bv-/.test(x)).join(' '); return k ? ' class="' + k + '"' : ''; });
    if (dss) tag2 = tag2.replace(/^<img\b/, '<img srcset="' + dss + '"');
    tag2 = tag2.replace(/^<img\b/, '<img fetchpriority="high" decoding="async"');
  }
  return html.slice(0, im.index) + tag2 + html.slice(im.index + im[0].length);
}

function seriesEarly(view) {
  return '<script>(function(){var b=document.body;b.classList.add("' + view + '","pg-view-early");' +
    'setTimeout(function(){if(!b.classList.contains("pg-view-ready"))b.classList.remove("pg-view-gallery","pg-view-model","pg-view-early");},6000);})();</script>';
}
// reqPath: the address asked for (its last part names the model, if it is one of this page's models)
export function withSeriesEarlyView(html, reqPath) {
  if (!html.includes('pg-series.js') || html.includes('pg-view-early')) return html;
  const body = html.match(/<body[^>]*\bpg-series\b[^>]*>/);
  if (!body) return html;
  if ((html.match(/\sid="model-[a-z0-9-]+"/g) || []).length < 2) return html;   // pg-series.js shows no view with fewer than two models
  let seg = '';
  try { seg = decodeURIComponent(String(reqPath || '').split('?')[0]).replace(/\/+$/, '').split('/').pop(); } catch (e) { /* keep '' */ }
  const isModel = seg && /^[a-z0-9-]+$/.test(seg) && html.includes('id="model-' + seg + '"');
  const at = body.index + body[0].length;
  return html.slice(0, at) + seriesEarly(isModel ? 'pg-view-model' : 'pg-view-gallery') + html.slice(at);
}

// 4) Styles that sit inside <body> move to the end of <head>.
//    The mirrored WordPress pages print some of their CSS inside the body: Elementor's per-widget stylesheets (<link> tags on
//    69 pages) and the WordPress / Divi style blocks (wp-block-library, global-styles, Divi's per-page module styles at the very
//    end of the page). The browser paints the top of the page before it reaches them, then re-lays it out when they apply:
//    e.g. on single-model series pages the phone-only copy of the intro is painted and then hidden (CLS ~0.1). Moved to the end
//    of <head> (same order as before, still after every head style), they apply before the first paint. Anything inside
//    <script>, <noscript>, <template>, <textarea> or a comment is left where it is. CLS_HEADSTYLES=0 turns this off.
const MOVE_STYLE_ID = /^(et-builder-module-design-[\w-]*|wp-block-library-inline-css|global-styles-inline-css)$/;
export function withHeadStyles(html) {
  if (process.env.CLS_HEADSTYLES === '0') return html;
  const headEnd = html.search(/<\/head>/i), bodyAt = html.search(/<body[\s>]/i);
  if (headEnd < 0 || bodyAt < 0 || bodyAt < headEnd) return html;
  // ranges in the body that are not markup
  const skip = [];
  for (const m of html.slice(bodyAt).matchAll(/<(script|noscript|template|textarea)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi)) skip.push([bodyAt + m.index, bodyAt + m.index + m[0].length]);
  const inSkip = i => skip.some(r => i >= r[0] && i < r[1]);
  const found = [];
  const re = /<link\b[^>]*\brel=["']?stylesheet["']?[^>]*>|<style\b([^>]*)>[\s\S]*?<\/style>/gi;
  re.lastIndex = bodyAt;
  let m;
  while ((m = re.exec(html))) {
    if (inSkip(m.index)) continue;
    if (m[0][1].toLowerCase() === 's') {                      // a <style> block: only the known WordPress / Divi ones
      const id = (m[1] && m[1].match(/\bid=["']([^"']+)["']/) || [])[1] || '';
      if (!MOVE_STYLE_ID.test(id)) continue;
    }
    found.push([m.index, m.index + m[0].length, m[0]]);
  }
  if (!found.length) return html;
  let out = '', last = 0;
  for (const [a, b] of found) { out += html.slice(last, a); last = b; }
  out += html.slice(last);
  const he = out.search(/<\/head>/i);
  return out.slice(0, he) + '<!-- styles moved from the body (cls-fixes.mjs) -->\n' + found.map(f => f[2]).join('\n') + '\n' + out.slice(he);
}
