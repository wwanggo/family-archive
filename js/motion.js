/* ============================================================
   OUR FAMILY ARCHIVE · motion.js
   The quiet moving parts of the editorial layout:
   hero marquee loop, sticky header state, mobile menu,
   scroll reveals, magnetic circular buttons, hero parallax.
   Everything here respects prefers-reduced-motion.
   ============================================================ */

(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- hero marquee ---------- */

  function buildMarquee() {
    var track = document.getElementById("marqueeTrack");
    if (!track) return;

    var item = track.querySelector(".marquee-item");
    if (!item) return;

    // enough copies that a half of the track is wider than any screen
    var copies = 8;
    var html = "";
    for (var i = 0; i < copies; i++) {
      html += '<span class="marquee-item">' + item.textContent + "</span>";
    }
    track.innerHTML = html;

  }

  /* ---------- sticky header ---------- */

  var topbar = document.getElementById("topbar");

  function headerState() {
    if (!topbar) return;
    topbar.classList.toggle("is-stuck", window.scrollY > 24);
  }

  /* ---------- mobile menu ---------- */

  var menuBtn = document.getElementById("menuBtn");
  var mobileMenu = document.getElementById("mobileMenu");

  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    mobileMenu.hidden = !open;
    document.body.classList.toggle("is-locked", open);
    document.body.classList.toggle("menu-open", open);
    if (open) {
      var first = mobileMenu.querySelector(".mobile-link");
      if (first) first.focus({ preventScroll: true });
    }
  }

  function menuIsOpen() {
    return menuBtn && menuBtn.getAttribute("aria-expanded") === "true";
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(!menuIsOpen());
    });
  }

  if (mobileMenu) {
    mobileMenu.addEventListener("click", function (event) {
      if (event.target.closest(".mobile-link")) setMenu(false);
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menuIsOpen()) {
      setMenu(false);
      if (menuBtn) menuBtn.focus();
    }
  });

  var desktopQuery = window.matchMedia("(min-width: 820px)");
  var onDesktop = function (e) {
    if (e.matches && menuIsOpen()) setMenu(false);
  };
  if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", onDesktop);
  else if (desktopQuery.addListener) desktopQuery.addListener(onDesktop);

  /* ---------- scroll reveal ---------- */

  var revealObserver = null;
  var watched = new WeakSet();

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var siblings = el.parentElement
            ? Array.prototype.indexOf.call(el.parentElement.children, el)
            : 0;
          el.style.transitionDelay = Math.min(siblings, 6) * 70 + "ms";
          el.classList.add("is-in");
          revealObserver.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
  }

  function reveal() {
    var nodes = document.querySelectorAll(".reveal");
    Array.prototype.forEach.call(nodes, function (el) {
      if (!revealObserver) {
        el.classList.add("is-in");
        return;
      }
      if (watched.has(el)) return;
      watched.add(el);
      revealObserver.observe(el);
    });
  }

  // new cards / notes are rendered later: pick them up as they appear
  if ("MutationObserver" in window) {
    var mutation = new MutationObserver(function () {
      reveal();
    });
    var roots = [document.getElementById("albumGrid"), document.getElementById("notesList")];
    roots.forEach(function (root) {
      if (root) mutation.observe(root, { childList: true });
    });
  }

  /* ---------- magnetic buttons ---------- */

  function magnetise(el) {
    var strength = 0.32;
    var max = 14;

    el.addEventListener("pointermove", function (event) {
      var r = el.getBoundingClientRect();
      var dx = (event.clientX - (r.left + r.width / 2)) * strength;
      var dy = (event.clientY - (r.top + r.height / 2)) * strength;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > max) {
        dx = (dx / d) * max;
        dy = (dy / d) * max;
      }
      el.style.transform = "translate3d(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px,0)";
    });

    el.addEventListener("pointerleave", function () {
      el.style.transform = "";
    });
  }

  if (fine && !reduce) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-magnetic]"), magnetise);
  }

  /* ---------- hero scroll button ---------- */

  var heroScroll = document.getElementById("heroScroll");
  if (heroScroll) {
    heroScroll.addEventListener("click", function () {
      var target = document.getElementById("albumsSection");
      if (!target) return;
      target.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start"
      });
    });
  }

  /* ---------- hero parallax ---------- */

  var heroImage = document.querySelector("#heroPortrait img");
  var hero = document.getElementById("hero");
  var ticking = false;

  function parallax() {
    if (!heroImage || !hero) return;
    var y = window.scrollY;
    if (y > hero.offsetHeight) return;
    var shift = Math.min(y * 0.12, 60);
    heroImage.style.transform = "translate3d(0," + shift.toFixed(2) + "px,0) scale(1.06)";
    ticking = false;
  }

  if (heroImage && !reduce) {
    window.addEventListener(
      "scroll",
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(parallax);
      },
      { passive: true }
    );
  }

  /* ---------- boot ---------- */

  buildMarquee();
  headerState();
  reveal();

  window.addEventListener("scroll", headerState, { passive: true });

  window.FAMotion = {
    reveal: reveal,
    closeMenu: function () { setMenu(false); }
  };
})();
