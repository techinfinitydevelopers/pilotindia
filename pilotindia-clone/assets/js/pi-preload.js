/* Pilot India preloader (2026-12-23): the logo-reveal film (assets/media/pilot-logo-reveal.mp4, 1080x1920 on white, silent).
   A full-screen card opens every visit to the home page, and the first page of any other visit. The logo is complete about 3 s
   into the film and then holds, so the card lifts once the page has loaded and the logo is formed (or when the film ends).
   Added to every page by serve.mjs, right after <head>, so no page file carries it. Self-contained.
   Not shown: in an iframe, in the admin editor, with reduced motion, or to automated browsers (audits); ?preloader=1 forces it.
   Click or press Escape to skip. It can never trap a visitor: if the film does not start, or after 10 s, it is removed. */
(function () {
  'use strict';
  var d = document, w = window, de = d.documentElement, loc = w.location, q = loc.search;
  var force = /[?&]preloader=(1|force)(&|$)/.test(q);
  if (!force) {
    if (navigator.webdriver) return;
    if (w.top !== w.self || /^\/admin(\/|$)/.test(loc.pathname) || /[?&]__cms=1(&|$)/.test(q)) return;
    if (w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      var home = loc.pathname === '/' || loc.pathname === '/index.html';
      if (!home && w.sessionStorage.getItem('pi_pl')) return;
      w.sessionStorage.setItem('pi_pl', '1');
    } catch (e) { /* storage blocked: show it */ }
  }

  var FILM = '/assets/media/pilot-logo-reveal.mp4?v=1';
  var FORMED = 3.4;                          // seconds into the film: the logo is complete

  var CSS =
    'html.pi-pl-on{overflow:hidden!important}' +
    'html.pi-pl-on:not(.pi-pl-go) .pi-hero,html.pi-pl-on:not(.pi-pl-go) .pi-hero *{animation-play-state:paused!important}' +   // the home hero's own intro waits for the card to lift
    '#pi-pl{position:fixed;inset:0;z-index:2147483600;background:#fff;overflow:hidden;clip-path:inset(0);transition:clip-path .65s cubic-bezier(.65,0,.25,1);cursor:pointer}' +
    '#pi-pl.is-out{clip-path:inset(0 0 100% 0)}' +
    '#pi-pl video{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,640px)!important;max-width:none!important;height:auto!important;aspect-ratio:9/16;margin:0;pointer-events:none}' +
    '#pi-pl .pl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '#pi-pl .pl-skip{position:absolute;right:20px;bottom:18px;padding:8px 14px;border:0;border-radius:999px;background:transparent;color:#4d4f55;font:600 13px/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}' +
    '#pi-pl .pl-skip:hover,#pi-pl .pl-skip:focus-visible{background:rgba(17,17,20,.07);outline:0}';

  var st = d.createElement('style'); st.id = 'pi-pl-css'; st.textContent = CSS; (d.head || de).appendChild(st);
  var ov = d.createElement('div');
  ov.id = 'pi-pl'; ov.setAttribute('role', 'status');
  ov.innerHTML = '<span class="pl-sr">Loading Pilot India</span><video muted playsinline preload="auto" aria-hidden="true"></video><button type="button" class="pl-skip">Skip</button>';
  de.classList.add('pi-pl-on');
  de.appendChild(ov);          // the script runs in <head>, before <body> exists: the card is the first thing painted

  var video = ov.querySelector('video'), finished = false, leaving = false, timers = [], src = '';
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function finish() {
    if (finished) return; finished = true;
    timers.forEach(clearTimeout);
    video.pause();
    if (src) URL.revokeObjectURL(src);
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    if (st.parentNode) st.parentNode.removeChild(st);
    de.classList.remove('pi-pl-on', 'pi-pl-go');
    try { w.dispatchEvent(new Event('pi-preloader-done')); } catch (e) { /* old browser */ }
  }
  function lift() { if (leaving || finished) return; leaving = true; ov.classList.add('is-out'); de.classList.add('pi-pl-go'); later(finish, 700); }
  ov.addEventListener('click', lift);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') lift(); });
  later(finish, 10000);        // whatever happens, the page is never held longer than this

  // The load event is listened for, not document.readyState: the site's script-delay loader fakes readyState.
  var loaded = false;
  w.addEventListener('load', function () { loaded = true; check(); });
  later(function () { loaded = true; check(); }, 5000);
  function check() { if (loaded && video.currentTime >= FORMED) lift(); }
  video.addEventListener('timeupdate', check);
  video.addEventListener('ended', lift);
  video.addEventListener('error', finish);

  var started = false;
  video.addEventListener('playing', function () { started = true; });
  later(function () { if (!started) lift(); }, 4000);   // very slow network or autoplay refused

  function play(url) {
    if (finished) return;
    video.muted = true;
    video.src = url;
    var p = video.play();
    if (p && p.catch) p.catch(finish);
  }
  // fetched whole and played from memory: the server sends no byte ranges, which Safari needs for a video address
  if (w.fetch && w.URL && URL.createObjectURL) {
    fetch(FILM).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) { src = URL.createObjectURL(b); play(src); })
      .catch(finish);
  } else play(FILM);
})();
