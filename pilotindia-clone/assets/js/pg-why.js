/* "Why professionals trust Pilot": plays the entrance once when the card scrolls into view. */
(function () {
  var el = document.querySelector('.pg-why__trust');
  if (!el) return;
  if (!('IntersectionObserver' in window)) return;          /* no observer: leave the static layout */
  el.classList.add('pg-why-anim');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); }
    });
  }, { threshold: 0.35 });
  io.observe(el);
})();
