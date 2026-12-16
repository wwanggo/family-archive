/* ============================================================
   FAMILY ARCHIVE · app.js
   Album grid, album detail, notes, view routing, lightbox.
   Content lives in the two arrays below — edit text and image
   paths there; the layout builds itself.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- helpers ---------- */

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function photo(src, cap, w, h) {
    return { src: src, cap: cap, w: w, h: h };
  }

  /* ---------- content ---------- */

  var CATEGORIES = ["ALL", "WEEKEND", "TRAVEL", "HOME", "EVERYDAY"];

  var ALBUMS = [
    {
      id: "weekend-walk",
      cat: "WEEKEND",
      title: "Weekend Walk · Seoul",
      date: "2026 · Spring",
      cover: "img/albums/weekend-walk/cover.jpg",
      note:
        "토요일 오후, 집에서 걸어 나와 동네를 한 바퀴.\n" +
        "아이는 자전거를, 우리는 커피를 들고 천천히 걸었습니다.\n" +
        "별일 없던 오후가 제일 오래 기억에 남습니다.",
      photos: [
        photo("img/albums/weekend-walk/p01.jpg", "01 · 골목의 오후", 1000, 1250),
        photo("img/albums/weekend-walk/p02.jpg", "02 · 걷던 길", 1200, 800),
        photo("img/albums/weekend-walk/p03.jpg", "03 · 자전거를 세워 둔 자리", 840, 1120),
        photo("img/albums/weekend-walk/p04.jpg", "04 · 창가의 빛", 1000, 1000),
        photo("img/albums/weekend-walk/p05.jpg", "05 · 해 지기 전", 1200, 800),
        photo("img/albums/weekend-walk/p06.jpg", "06 · 돌아오는 길", 840, 1120)
      ]
    },
    {
      id: "winter-trip-fukuoka",
      cat: "TRAVEL",
      title: "Winter Trip · Fukuoka",
      date: "2026 · Winter",
      cover: "img/albums/winter-trip-fukuoka/cover.jpg",
      note:
        "셋이 처음으로 짐을 작게 꾸려 떠난 겨울 여행.\n" +
        "아침 시장에서 뜨거운 국물을 먹고, 오후엔 공원을 걸었습니다.\n" +
        "사진은 흔들렸지만 그날의 공기는 남아 있습니다.",
      photos: [
        photo("img/albums/winter-trip-fukuoka/p01.jpg", "01 · 도착한 아침", 1000, 1250),
        photo("img/albums/winter-trip-fukuoka/p02.jpg", "02 · 시장 골목", 1200, 800),
        photo("img/albums/winter-trip-fukuoka/p03.jpg", "03 · 창밖의 도시", 840, 1120),
        photo("img/albums/winter-trip-fukuoka/p04.jpg", "04 · 공원의 나무", 1200, 800),
        photo("img/albums/winter-trip-fukuoka/p05.jpg", "05 · 저녁 산책", 1000, 1000),
        photo("img/albums/winter-trip-fukuoka/p06.jpg", "06 · 돌아가는 공항", 840, 1120)
      ]
    },
    {
      id: "sunday-kitchen",
      cat: "HOME",
      title: "Sunday Kitchen",
      date: "2026 · Autumn",
      cover: "img/albums/sunday-kitchen/cover.jpg",
      note:
        "일요일 오전은 늘 부엌에서 시작합니다.\n" +
        "아이는 반죽을, 우리는 상을 차렸습니다.\n" +
        "타이머가 울리기 전까지의 그 몇 분이 좋습니다.",
      photos: [
        photo("img/albums/sunday-kitchen/p01.jpg", "01 · 반죽", 1000, 1250),
        photo("img/albums/sunday-kitchen/p02.jpg", "02 · 창가의 상", 1200, 800),
        photo("img/albums/sunday-kitchen/p03.jpg", "03 · 기다리는 시간", 840, 1120),
        photo("img/albums/sunday-kitchen/p04.jpg", "04 · 오후의 부엌", 1000, 1000),
        photo("img/albums/sunday-kitchen/p05.jpg", "05 · 다 먹은 접시", 1200, 800)
      ]
    },
    {
      id: "first-snow",
      cat: "EVERYDAY",
      title: "First Snow · The Park",
      date: "2026 · Winter",
      cover: "img/albums/first-snow/cover.jpg",
      note:
        "첫눈이 와서 셋이 같은 옷을 꺼내 입었습니다.\n" +
        "공원엔 발자국이 몇 개 없었고, 아이가 먼저 달려갔습니다.\n" +
        "돌아오는 길에 손이 시려워 서로 잡았습니다.",
      photos: [
        photo("img/albums/first-snow/p01.jpg", "01 · 첫눈", 1000, 1250),
        photo("img/albums/first-snow/p02.jpg", "02 · 공원 입구", 1200, 800),
        photo("img/albums/first-snow/p03.jpg", "03 · 눈 위의 발자국", 840, 1120),
        photo("img/albums/first-snow/p04.jpg", "04 · 나무 아래", 1000, 1000),
        photo("img/albums/first-snow/p05.jpg", "05 · 집으로", 1200, 800)
      ]
    }
  ];

  var NOTES = [
    {
      date: "2026 · 12 · 06",
      title: "첫눈이 온 날",
      text: "아침에 창문을 열었더니 세상이 조금 조용해져 있었다. 아이가 장갑을 못 찾아서 셋이 10분을 뒤졌다. 결국 주머니에 있었다.",
      tag: "EVERYDAY"
    },
    {
      date: "2026 · 11 · 22",
      title: "여행 가방 싸기",
      text: "셋이 3박 4일을 가는데 가방은 하나로 끝냈다. 아이가 자기 양말을 세 켤레만 넣겠다고 우겼고, 그게 맞는 것 같았다.",
      tag: "TRAVEL"
    },
    {
      date: "2026 · 11 · 09",
      title: "일요일의 부엌",
      text: "반죽이 두 배로 부풀었다. 아이가 타이머를 3분마다 확인했다. 오븐 앞에서 셋이 같이 기다리는 시간이 제일 좋다.",
      tag: "HOME"
    },
    {
      date: "2026 · 10 · 18",
      title: "걸어서 다녀온 오후",
      text: "차를 두고 걸었다. 아무 계획 없이 나왔는데 4킬로미터를 걸었다. 아이가 마지막엔 업혀서 잠들었다.",
      tag: "WEEKEND"
    },
    {
      date: "2026 · 09 · 27",
      title: "사진을 정리하며",
      text: "몇 년치 사진을 폴더별로 옮겼다. 잘 찍힌 사진보다, 초점이 나간 사진들이 더 오래 보게 된다.",
      tag: "ARCHIVE"
    },
    {
      date: "2026 · 08 · 30",
      title: "여름의 끝",
      text: "수영장 물이 벌써 차가웠다. 아이는 끝까지 안 나오려고 했고, 우리는 그걸로 한 시간을 더 있었다.",
      tag: "EVERYDAY"
    }
  ];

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

  var lightbox = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  var lbCaption = document.getElementById("lbCaption");

  var currentFilter = "ALL";
  var currentPhotos = [];
  var lbIndex = 0;

  /* ---------- album grid ---------- */

  function renderFilters() {
    albumFilters.innerHTML = CATEGORIES.map(function (cat) {
      return '<button class="chip' + (cat === currentFilter ? " is-active" : "") +
        '" type="button" data-cat="' + esc(cat) + '" aria-pressed="' +
        (cat === currentFilter ? "true" : "false") + '">' + esc(cat) + "</button>";
    }).join("");
  }

  function renderGrid() {
    var items = ALBUMS.filter(function (a) {
      return currentFilter === "ALL" || a.cat === currentFilter;
    });

    albumEmpty.hidden = items.length > 0;
    albumGrid.innerHTML = items.map(function (album) {
      var meta = album.photos.length + " Photos";
      return '' +
        '<button class="album-card" type="button" data-id="' + esc(album.id) + '" ' +
        'aria-label="' + esc(album.title) + " 앨범 열기\">" +
          '<span class="album-thumb">' +
            '<img src="' + esc(album.cover) + '" alt="' + esc(album.title) + '" loading="lazy" decoding="async" />' +
            '<span class="album-cat">' + esc(album.cat) + "</span>" +
          "</span>" +
          '<span class="album-title">' + esc(album.title) + "</span>" +
          '<span class="album-meta">' + esc(album.date) + " · " + esc(meta) + "</span>" +
        "</button>";
    }).join("");

    Array.prototype.forEach.call(albumGrid.querySelectorAll(".album-card"), function (card) {
      card.addEventListener("click", function () {
        go("album/" + card.getAttribute("data-id"));
      });
    });
  }

  renderFilters();
  renderGrid();

  albumFilters.addEventListener("click", function (event) {
    var chip = event.target.closest(".chip");
    if (!chip) return;
    currentFilter = chip.getAttribute("data-cat");
    renderFilters();
    renderGrid();
  });

  /* ---------- album detail ---------- */

  function renderDetail(album) {
    detailTag.textContent =
      album.cat + " · " + album.date + " · " + album.photos.length + " Photos";
    detailTitle.textContent = album.title;
    detailNote.textContent = album.note;

    masonryGrid.innerHTML = album.photos.map(function (p, pos) {
      return '' +
        '<button class="masonry-item" type="button" data-pos="' + pos + '" ' +
        'aria-label="' + esc(p.cap) + " 크게 보기\">" +
          '<img src="' + esc(p.src) + '" alt="' + esc(p.cap) + '" width="' + p.w + '" height="' + p.h +
          '" loading="lazy" decoding="async" />' +
          '<span class="masonry-caption">' + esc(p.cap) + "</span>" +
        "</button>";
    }).join("");

    currentPhotos = album.photos;

    Array.prototype.forEach.call(masonryGrid.querySelectorAll(".masonry-item"), function (el) {
      el.addEventListener("click", function () {
        openLightbox(parseInt(el.getAttribute("data-pos"), 10));
      });
    });
  }

  /* ---------- notes ---------- */

  function renderNotes() {
    notesList.innerHTML = NOTES.map(function (note) {
      return '' +
        '<li class="note-item">' +
          '<span class="note-date">' + esc(note.date) + "</span>" +
          '<div class="note-body">' +
            '<h2 class="note-title">' + esc(note.title) + "</h2>" +
            '<p class="note-text">' + esc(note.text) + "</p>" +
            '<span class="note-tag">' + esc(note.tag) + "</span>" +
          "</div>" +
        "</li>";
    }).join("");
  }

  renderNotes();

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

    if (name !== "play" && GAME_API.leave) GAME_API.leave();
  }

  function render() {
    var route = parseHash();

    if (route.view === "detail") {
      var album = null;
      for (var i = 0; i < ALBUMS.length; i++) {
        if (ALBUMS[i].id === route.id) { album = ALBUMS[i]; break; }
      }
      if (!album) {
        go("albums", true);
        return;
      }
      renderDetail(album);
      setView("detail");
    } else {
      setView(route.view);
      if (route.view === "play" && GAME_API.enter) GAME_API.enter();
    }

    document.title = route.view === "detail" && views.detail.classList.contains("is-open")
      ? detailTitle.textContent + " · Our Family Archive"
      : "Our Family Archive · Life, Travel, Days";
  }

  function go(path, replace) {
    var target = "#/" + path;
    if (location.hash === target) {
      render();
      return;
    }
    if (replace && history.replaceState) {
      history.replaceState(null, "", target);
      render();
    } else {
      location.hash = target;
    }
  }

  navBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      go(btn.getAttribute("data-view"));
    });
  });

  document.getElementById("logoHome").addEventListener("click", function () {
    go("albums");
  });

  document.getElementById("backBtn").addEventListener("click", function () {
    go("albums");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("hashchange", function () {
    render();
    window.scrollTo({ top: 0, behavior: "auto" });
  });

  render();
  window.scrollTo(0, 0);

  /* ---------- lightbox ---------- */

  function openLightbox(index) {
    if (!currentPhotos.length) return;
    lbIndex = (index + currentPhotos.length) % currentPhotos.length;
    var p = currentPhotos[lbIndex];
    lbImg.src = p.src;
    lbImg.alt = p.cap;
    lbCaption.textContent = p.cap + "  ·  " + (lbIndex + 1) + " / " + currentPhotos.length;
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
    lbCaption.textContent = p.cap + "  ·  " + (lbIndex + 1) + " / " + currentPhotos.length;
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

  /* ---------- ticker / footer ---------- */

  var ticker = document.getElementById("ticker");
  try {
    if (sessionStorage.getItem("fa.ticker") === "closed") ticker.hidden = true;
  } catch (e) {}

  document.getElementById("tickerClose").addEventListener("click", function () {
    ticker.hidden = true;
    try { sessionStorage.setItem("fa.ticker", "closed"); } catch (e) {}
  });

  document.getElementById("footerYear").textContent = String(new Date().getFullYear());

  /* ---------- hand the game switcher its API ---------- */

  window.FamilyArchive = {
    registerGames: function (api) { GAME_API = api; },
    currentView: function () { return parseHash().view; }
  };
})();
