/* ============================================================
   FAMILY ARCHIVE · app.js
   Renders every view from the content model in content.js:
   hero, album grid, album detail, notes, routing, lightbox.
   Text is editable in place (see edit.js) — every string carries
   a data-path into the same model.
   ============================================================ */

(function () {
  "use strict";

  var C = window.FAContent;

  /* ---------- helpers ---------- */

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function two(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function styleClass(style) {
    if (!style) return "";
    var size = (style.size || "M").toLowerCase();
    var align = (style.align || "left").toLowerCase();
    return " sz-" + size + " al-" + align;
  }

  function path(parts) {
    return parts.join(".");
  }

  /* ---------- element refs ---------- */

  var navBtns = Array.prototype.slice.call(document.querySelectorAll(".nav-btn"));
  var views = {
    albums: document.getElementById("view-albums"),
    detail: document.getElementById("view-detail"),
    notes: document.getElementById("view-notes"),
    play: document.getElementById("view-play"),
    about: document.getElementById("view-about")
  };

  var albumGrid = document.getElementById("albumGrid");
  var albumFilters = document.getElementById("albumFilters");
  var albumEmpty = document.getElementById("albumEmpty");
  var masonryGrid = document.getElementById("masonryGrid");
  var notesList = document.getElementById("notesList");

  var detailTag = document.getElementById("detailTag");
  var detailTitle = document.getElementById("detailTitle");
  var detailNote = document.getElementById("detailNote");
  var detailView = document.getElementById("view-detail");

  var lightbox = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  var lbDate = document.getElementById("lbDate");
  var lbText = document.getElementById("lbText");

  var currentFilter = "ALL";
  var currentPhotos = [];
  var lbIndex = 0;
  var openedAlbum = null;

  /* ---------- site copy ---------- */

  function setText(selector, value) {
    var el = document.querySelector(selector);
    if (el) el.textContent = value;
  }

  function renderSite() {
    var site = C.get().site;

    setText("[data-path='site.brand']", site.brand);
    setText("[data-path='site.topline']", site.topline);
    setText("[data-path='site.locate']", site.locate);
    setText("[data-path='site.tagline']", site.tagline);
    setText("[data-path='site.albumsTitle']", site.albumsTitle);
    setText("[data-path='site.albumsLede']", site.albumsLede);
    setText("[data-path='site.notesTitle']", site.notesTitle);
    setText("[data-path='site.notesLede']", site.notesLede);
    setText("[data-path='site.playTitle']", site.playTitle);
    setText("[data-path='site.playLede']", site.playLede);
    setText("[data-path='site.aboutStatement']", site.aboutStatement);
    setText("[data-path='site.aboutBio']", site.aboutBio);

    var marqueeText = site.marquee;
    Array.prototype.forEach.call(document.querySelectorAll(".marquee-item"), function (item) {
      item.textContent = marqueeText + "\u00a0";
    });

    var heroEl = document.getElementById("hero");
    if (heroEl) {
      heroEl.className = "hero" + styleClass(site.hero);
      heroEl.setAttribute("data-style-group", "site.hero");
    }

    Array.prototype.forEach.call(document.querySelectorAll(".section-title"), function (title) {
      title.setAttribute("data-style-group", "site.section");
      title.classList.remove("sz-s", "sz-m", "sz-l", "al-left", "al-center", "al-right");
      var classes = styleClass(site.section).trim().split(" ");
      classes.forEach(function (cls) {
        if (cls) title.classList.add(cls);
      });
    });

    var list = document.querySelector(".about-list");
    if (list && site.aboutList) {
      list.innerHTML = site.aboutList
        .map(function (row) {
          return "<li><span>" + esc(row[0]) + "</span><span>" + esc(row[1]) + "</span></li>";
        })
        .join("");
    }

    document.title = "Our Family Archive · Life, Travel, Days";
  }

  /* ---------- album filters ---------- */

  function categories() {
    var seen = ["ALL"];
    C.get().albums.forEach(function (album) {
      if (seen.indexOf(album.cat) === -1) seen.push(album.cat);
    });
    return seen;
  }

  function renderFilters() {
    albumFilters.innerHTML = categories()
      .map(function (cat) {
        return (
          '<button class="chip' +
          (cat === currentFilter ? " is-active" : "") +
          '" type="button" data-cat="' +
          esc(cat) +
          '" aria-pressed="' +
          (cat === currentFilter ? "true" : "false") +
          '">' +
          esc(cat) +
          "</button>"
        );
      })
      .join("");
  }

  /* ---------- album grid ---------- */

  function renderGrid() {
    var albums = C.get().albums;
    var items = albums
      .map(function (album, index) {
        return { album: album, index: index };
      })
      .filter(function (item) {
        return currentFilter === "ALL" || item.album.cat === currentFilter;
      });

    albumEmpty.hidden = items.length > 0;

    albumGrid.innerHTML = items
      .map(function (item, position) {
        var album = item.album;
        var i = item.index;
        var cover = album.cover || (album.photos[0] && album.photos[0].src) || "";
        return (
          '<button class="album-card reveal' +
          styleClass(album) +
          '" type="button" data-id="' +
          esc(album.id) +
          '" data-album="' +
          i +
          '" data-style-group="albums.' +
          i +
          '" aria-label="' +
          esc(album.title) +
          " 앨범 열기\">" +
          '<span class="album-top">' +
          '<span class="album-index">' +
          two(position + 1) +
          "</span>" +
          "<span>" +
          '<span data-path="' + path(["albums", i, "date"]) + '">' + esc(album.date) + "</span>" +
          " · " +
          album.photos.length +
          " Photos</span>" +
          "</span>" +
          '<span class="album-thumb">' +
          '<img src="' + esc(cover) + '" alt="' + esc(album.title) + '" loading="lazy" decoding="async" />' +
          '<span class="album-cat" data-path="' + path(["albums", i, "cat"]) + '">' + esc(album.cat) + "</span>" +
          '<span class="album-open" aria-hidden="true">&nearr;</span>' +
          "</span>" +
          '<span class="album-title" data-path="' + path(["albums", i, "title"]) + '">' + esc(album.title) + "</span>" +
          '<span class="album-meta">' + esc(album.cat) + " · " + esc(album.date) + "</span>" +
          "</button>"
        );
      })
      .join("");

    Array.prototype.forEach.call(albumGrid.querySelectorAll(".album-card"), function (card) {
      card.addEventListener("click", function () {
        if (document.body.classList.contains("is-editing")) return;
        go("album/" + card.getAttribute("data-id"));
      });
    });

    if (window.FAMotion) window.FAMotion.reveal();
  }

  renderFilters();

  albumFilters.addEventListener("click", function (event) {
    var chip = event.target.closest(".chip");
    if (!chip) return;
    currentFilter = chip.getAttribute("data-cat");
    renderFilters();
    renderGrid();
  });

  /* ---------- album detail ---------- */

  function renderDetail(album, index) {
    openedAlbum = album;
    detailTag.textContent =
      album.cat + " · " + album.date + " · " + album.photos.length + " Photos";
    detailTitle.textContent = album.title;
    detailTitle.className = "detail-title" + styleClass(album);
    detailTitle.setAttribute("data-path", path(["albums", index, "title"]));
    detailTitle.setAttribute("data-style-group", path(["albums", index]));
    detailTitle.setAttribute("data-album", String(index));

    detailNote.textContent = album.note;
    detailNote.setAttribute("data-path", path(["albums", index, "note"]));
    detailNote.setAttribute("data-album", String(index));

    masonryGrid.innerHTML = album.photos
      .map(function (p, pos) {
        var photoPath = path(["albums", index, "photos", pos]);
        var photoDate = p.date || "";
        return (
          '<button class="masonry-item" type="button" data-pos="' + pos + '" data-album="' + index +
          '" data-photo="' + pos + '" aria-label="' + esc(p.cap) +
          (photoDate ? " · " + esc(photoDate) : "") + ' 크게 보기">' +
          '<img src="' + esc(p.src) + '" alt="' + esc(p.cap) + '" width="' + p.w + '" height="' + p.h +
          '" loading="lazy" decoding="async" />' +
          '<span class="masonry-foot">' +
          '<span class="masonry-date" data-path="' + photoPath + '.date">' + esc(photoDate) + "</span>" +
          '<span class="masonry-caption' + styleClass({ size: p.size || "M", align: "left" }) +
          '" data-path="' + photoPath + '.cap' +
          '" data-style-group="' + photoPath + '">' + esc(p.cap) + "</span>" +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    currentPhotos = album.photos;

    Array.prototype.forEach.call(masonryGrid.querySelectorAll(".masonry-item"), function (el) {
      el.addEventListener("click", function (event) {
        if (document.body.classList.contains("is-editing")) return;
        if (event.target.closest(".masonry-caption") && document.body.classList.contains("is-editing")) return;
        openLightbox(parseInt(el.getAttribute("data-pos"), 10));
      });
    });
  }

  /* ---------- notes ---------- */

  function renderNotes() {
    var notes = C.get().notes;
    var site = C.get().site;

    notesList.innerHTML = notes
      .map(function (note, i) {
        return (
          '<li class="note-item reveal">' +
          '<div class="note-meta">' +
          '<span class="note-date" data-path="' + path(["notes", i, "date"]) + '">' + esc(note.date) + "</span>" +
          '<span class="note-tag" data-path="' + path(["notes", i, "tag"]) + '">' + esc(note.tag) + "</span>" +
          "</div>" +
          '<div class="note-body">' +
          '<h2 class="note-title' + styleClass(site.notes) + '" data-path="' + path(["notes", i, "title"]) +
          '" data-style-group="site.notes">' + esc(note.title) + "</h2>" +
          '<p class="note-text" data-path="' + path(["notes", i, "text"]) + '">' + esc(note.text) + "</p>" +
          "</div>" +
          "</li>"
        );
      })
      .join("");

    if (window.FAMotion) window.FAMotion.reveal();
  }

  /* ---------- view routing ---------- */

  var GAME_API = { enter: function () {}, leave: function () {} };

  function parseHash() {
    var raw = (location.hash || "").replace(/^#\/?/, "");
    if (!raw) return { view: "albums" };
    var parts = raw.split("/");
    if (parts[0] === "album" && parts[1]) return { view: "detail", id: decodeURIComponent(parts[1]) };
    if (views[parts[0]] && parts[0] !== "detail") return { view: parts[0] };
    return { view: "albums" };
  }

  function setView(name) {
    Object.keys(views).forEach(function (key) {
      views[key].classList.toggle("is-open", key === name);
    });

    var navKey = name === "detail" ? "albums" : name;
    navBtns.forEach(function (btn) {
      var on = btn.getAttribute("data-view") === navKey;
      btn.classList.toggle("is-active", on);
      if (on) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    Array.prototype.forEach.call(document.querySelectorAll(".mobile-link"), function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-view") === navKey);
    });

    if (name !== "play" && GAME_API.leave) GAME_API.leave();
  }

  function render() {
    var route = parseHash();

    if (route.view === "detail") {
      var albums = C.get().albums;
      var index = -1;
      for (var i = 0; i < albums.length; i++) {
        if (albums[i].id === route.id) {
          index = i;
          break;
        }
      }
      if (index === -1) {
        go("albums", true);
        return;
      }
      renderDetail(albums[index], index);
      setView("detail");
      document.title = albums[index].title + " · Our Family Archive";
    } else {
      setView(route.view);
      if (route.view === "play" && GAME_API.enter) GAME_API.enter();
      document.title = "Our Family Archive · Life, Travel, Days";
    }

    if (window.FAMotion) window.FAMotion.reveal();
  }

  function go(target, replace) {
    var hash = "#/" + target;
    if (location.hash === hash) {
      render();
      return;
    }
    if (replace && history.replaceState) {
      history.replaceState(null, "", hash);
      render();
    } else {
      location.hash = hash;
    }
  }

  navBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      go(btn.getAttribute("data-view"));
    });
  });

  Array.prototype.forEach.call(
    document.querySelectorAll(".footer-link, .mobile-link"),
    function (btn) {
      btn.addEventListener("click", function () {
        var view = btn.getAttribute("data-view");
        if (!view) return;
        go(view);
      });
    }
  );

  document.getElementById("logoHome").addEventListener("click", function (event) {
    event.preventDefault();
    go("albums");
  });

  document.getElementById("backBtn").addEventListener("click", function () {
    go("albums");
    window.scrollTo({ top: 0, behavior: "auto" });
  });

  window.addEventListener("hashchange", function () {
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  });

  document.getElementById("footerYear").textContent = String(new Date().getFullYear());

  /* ---------- lightbox ---------- */

  function openLightbox(index) {
    if (!currentPhotos.length) return;
    lbIndex = (index + currentPhotos.length) % currentPhotos.length;
    var p = currentPhotos[lbIndex];
    lbImg.src = p.src;
    lbImg.alt = p.cap;
    showLightboxCaption(p);
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
    document.getElementById("lbClose").focus();
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";
    lbImg.removeAttribute("src");
  }

  function stepLightbox(delta) {
    if (!currentPhotos.length) return;
    lbIndex = (lbIndex + delta + currentPhotos.length) % currentPhotos.length;
    var p = currentPhotos[lbIndex];
    lbImg.src = p.src;
    lbImg.alt = p.cap;
    showLightboxCaption(p);
  }

  function showLightboxCaption(photo) {
    if (lbDate) {
      lbDate.textContent = photo.date || "";
      lbDate.hidden = !photo.date;
    }
    if (lbText) {
      lbText.textContent = photo.cap + "  ·  " + (lbIndex + 1) + " / " + currentPhotos.length;
    }
  }

  document.getElementById("lbClose").addEventListener("click", closeLightbox);
  document.getElementById("lbPrev").addEventListener("click", function () { stepLightbox(-1); });
  document.getElementById("lbNext").addEventListener("click", function () { stepLightbox(1); });

  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", function (event) {
    if (!lightbox.classList.contains("is-open")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") stepLightbox(-1);
    if (event.key === "ArrowRight") stepLightbox(1);
  });

  var touchStartX = 0;
  var touchStartY = 0;

  lightbox.addEventListener("touchstart", function (event) {
    if (!event.touches.length) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  lightbox.addEventListener("touchend", function (event) {
    if (!event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - touchStartX;
    var dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
      stepLightbox(dx < 0 ? 1 : -1);
    }
  });

  /* ---------- boot ---------- */

  function renderAll() {
    renderSite();
    renderFilters();
    renderGrid();
    renderNotes();
    render();
  }

  renderAll();
  window.scrollTo(0, 0);

  window.FamilyArchive = {
    registerGames: function (api) { GAME_API = api; },
    currentView: function () { return parseHash().view; },
    openedAlbum: function () { return openedAlbum; }
  };

  window.FA = {
    render: renderAll,
    grid: function () { renderFilters(); renderGrid(); },
    notes: renderNotes,
    site: renderSite,
    go: go
  };
})();
