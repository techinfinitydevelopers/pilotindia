/* ==========================================================================
   Framer Dynamic Navbar — Interactive Controller
   Framer Component: https://framer.com/m/Dyanmic-Navbar-MD51bK.js@mDPLUu5eFS42KaFa2LkM
   ========================================================================== */

(function () {
  'use strict';

  function initDynamicNavbar() {
    var pill = document.getElementById('framer-dyn-pill');
    var sectionText = document.getElementById('framer-dyn-section-text');
    var sectionBadge = document.querySelector('.framer-dyn-section');
    var burger = document.querySelector('.framer-dyn-burger');
    var drawer = document.getElementById('framer-dyn-mobile-drawer');
    var dropdownParent = document.querySelector('.framer-dyn-dropdown-parent');
    var dropdown = document.querySelector('.framer-dyn-dropdown');

    if (!pill) return;

    var currentSection = '';
    var isScrolled = false;
    var scrollThreshold = 80;

    // 1. Detect scroll position and toggle Static vs Scrolled / Collapsed
    function updateScrollState() {
      var scrollY = window.pageYOffset || document.documentElement.scrollTop;
      var nowScrolled = scrollY > scrollThreshold;

      if (nowScrolled !== isScrolled) {
        isScrolled = nowScrolled;
        if (isScrolled) {
          pill.classList.add('is-scrolled', 'is-collapsed');
        } else {
          pill.classList.remove('is-scrolled', 'is-collapsed', 'is-expanded');
        }
      }
    }

    window.addEventListener('scroll', updateScrollState, { passive: true });
    updateScrollState();

    // 2. Hover to Expand when scrolled
    var hoverTimer = null;
    pill.addEventListener('mouseenter', function () {
      if (isScrolled) {
        clearTimeout(hoverTimer);
        pill.classList.remove('is-collapsed');
        pill.classList.add('is-expanded');
      }
    });

    pill.addEventListener('mouseleave', function () {
      if (isScrolled) {
        hoverTimer = setTimeout(function () {
          pill.classList.remove('is-expanded');
          pill.classList.add('is-collapsed');
        }, 150);
      }
    });

    // 3. Section Tracker with Framer spring morph animation
    function setSectionTitle(newTitle) {
      if (!newTitle || newTitle === currentSection || !sectionText) return;
      currentSection = newTitle;

      // Framer appear animation: blur(10px) -> blur(0), translateY(8px) -> translateY(0)
      sectionText.classList.add('is-animating');
      setTimeout(function () {
        sectionText.textContent = newTitle;
        requestAnimationFrame(function () {
          sectionText.classList.remove('is-animating');
        });
      }, 100);
    }

    // Identify candidate sections
    var sections = Array.from(document.querySelectorAll('section, main > div, #main-footer, .pi-f2, footer'));
    
    function getSectionName(el) {
      if (el.getAttribute('data-nav-title')) return el.getAttribute('data-nav-title');
      
      var id = el.id || '';
      var cls = el.className || '';

      if (cls.indexOf('pi-hero') !== -1) return 'Hero';
      if (cls.indexOf('pi-stats') !== -1 || cls.indexOf('pi-deck') !== -1) return '700+ Dealers';
      if (id === 'products' || cls.indexOf('pi-showcase') !== -1) return 'Products';
      if (cls.indexOf('pi-about') !== -1) return 'About Pilot';
      if (cls.indexOf('pi-cap-sec') !== -1) return 'Manufacturing';
      if (id === 'industries' || cls.indexOf('pi-ind') !== -1) return 'Industries';
      if (cls.indexOf('pi-ins') !== -1) return 'Insights';
      if (cls.indexOf('pi-close') !== -1) return 'Get in Touch';
      if (id === 'main-footer' || cls.indexOf('pi-f2') !== -1) return 'Network';

      // Fallback: search for first h1 or h2
      var h = el.querySelector('h1, h2');
      if (h) {
        var txt = (h.textContent || '').trim().replace(/\s+/g, ' ');
        if (txt.length > 25) txt = txt.slice(0, 22) + '...';
        if (txt) return txt;
      }

      if (id) {
        return id.replace(/[-_]/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      }

      return 'Pilot India';
    }

    // Track active section via IntersectionObserver or viewport position
    if ('IntersectionObserver' in window && sections.length > 0) {
      var observer = new IntersectionObserver(function (entries) {
        // the observer only says WHEN to look; the label is the section crossing the line 32% down the screen.
        // (Per-entry ratios broke with the pinned Industries line, which is several screens tall: a short
        // section leaving the band could re-assert itself over it.)
        var y = window.innerHeight * 0.32, hit = null;
        for (var i = 0; i < sections.length; i++) {
          var r = sections[i].getBoundingClientRect();
          if (r.height && r.top <= y && r.bottom > y) hit = sections[i];
        }
        if (hit) { var name = getSectionName(hit); if (name) setSectionTitle(name); }
      }, {
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0, 0.15, 0.4, 0.6, 0.8, 1]
      });

      sections.forEach(function (sec) {
        observer.observe(sec);
      });
    } else {
      // Fallback on scroll
      window.addEventListener('scroll', function () {
        var scrollPos = window.pageYOffset + 200;
        for (var i = sections.length - 1; i >= 0; i--) {
          var sec = sections[i];
          if (sec.offsetTop <= scrollPos) {
            setSectionTitle(getSectionName(sec));
            break;
          }
        }
      }, { passive: true });
    }

    // 4. Click on Section badge scrolls smoothly to current section
    if (sectionBadge) {
      sectionBadge.addEventListener('click', function () {
        // Toggle expand so user can see links easily
        pill.classList.toggle('is-expanded');
        pill.classList.toggle('is-collapsed');
      });
    }

    // 5. Mobile Burger & Drawer
    if (burger && drawer) {
      burger.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = burger.getAttribute('aria-expanded') === 'true';
        burger.setAttribute('aria-expanded', String(!open));
        drawer.classList.toggle('is-open', !open);
      });

      document.addEventListener('click', function (e) {
        if (!pill.contains(e.target) && !drawer.contains(e.target)) {
          burger.setAttribute('aria-expanded', 'false');
          drawer.classList.remove('is-open');
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          burger.setAttribute('aria-expanded', 'false');
          drawer.classList.remove('is-open');
        }
      });
    }

    // 6. Products dropdown hover/click disclosure for touch
    if (dropdownParent && dropdown) {
      var dropdownBtn = dropdownParent.querySelector('button');
      if (dropdownBtn) {
        dropdownBtn.addEventListener('click', function (e) {
          if (window.innerWidth <= 900) return;
          e.preventDefault();
          // with a mouse the dropdown opens on hover, so a click on "Products" opens the Products page;
          // on touch screens a tap still opens the dropdown (which starts with "All products")
          if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) { window.location.href = '/products'; return; }
          dropdown.classList.toggle('is-open');
        });
      }
      // "All products" at the top of the dropdown: the full catalogue page (pages/products.html, URL /products)
      var ddList = dropdown.querySelector('.framer-dyn-dropdown-list');
      if (ddList && !ddList.querySelector('.pi-nav-all')) {
        var all = document.createElement('li');
        all.className = 'pi-nav-all';
        all.innerHTML = '<a href="/products"><span class="framer-dyn-dd-title">All products</span><span class="framer-dyn-dd-desc">Every line, series and model</span></a>';
        ddList.insertBefore(all, ddList.firstChild);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDynamicNavbar);
  } else {
    initDynamicNavbar();
  }
})();
