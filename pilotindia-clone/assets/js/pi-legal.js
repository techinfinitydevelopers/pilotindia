/* Legal pages (2026-12-10): highlights the contents entry of the section being read, keeps it in view, and fills the reading-progress bar.
   Runs at once (deferred script): the mirrored pages' Airlift loader holds DOMContentLoaded until the first mouse move. */
(function () {
  'use strict';
  var wrap = document.querySelector('.pp-wrap'); if (!wrap) return;
  var links = [].slice.call(wrap.querySelectorAll('.pp-nav a[href^="#"]'));
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var bar = document.createElement('div'); bar.className = 'pp-progress'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
  var cur = -1, tick = false;
  function setActive(i) {
    if (i === cur) return; cur = i;
    links.forEach(function (a, k) { a.classList.toggle('is-active', k === i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (i < 0) { var o = wrap.querySelector('.pp-nav ol'); if (o) o.scrollLeft = 0; return; }
    var a = links[i], box = a && a.closest('.pp-nav'); if (!a || !box) return;
    var ol = a.closest('ol');
    if (getComputedStyle(ol).display === 'flex') ol.scrollTo({ left: a.parentNode.offsetLeft - 16, behavior: 'smooth' });   // phones: chip strip
    else if (a.offsetTop < box.scrollTop + 40 || a.offsetTop > box.scrollTop + box.clientHeight - 60) box.scrollTo({ top: a.offsetTop - box.clientHeight / 2, behavior: 'smooth' });
  }
  function update() {
    tick = false;
    var r = wrap.getBoundingClientRect(), total = r.height - window.innerHeight;
    bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, total > 0 ? -r.top / total : 0)) + ')';
    var at = -1; for (var i = 0; i < secs.length; i++) { if (secs[i] && secs[i].getBoundingClientRect().top <= 150) at = i; }
    setActive(at);
  }
  function req() { if (!tick) { tick = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req); update();
})();
