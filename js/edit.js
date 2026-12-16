/* ============================================================
   FAMILY ARCHIVE · edit.js
   In-browser Edit mode.

   Everything you type is written into the content model and kept
   in localStorage right away, so the page comes back the same
   after a reload. The panel can reset it, copy/export it as JSON
   (to hand to Pickle for a permanent commit), and swap or add
   photos from the device for a local preview.
   ============================================================ */

(function () {
  "use strict";

  var C = window.FAContent;
  var editing = false;
  var selected = null;
  var saveTimer = 0;
  var warnedQuota = false;

  /* ---------- tiny helpers ---------- */

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function getPath(obj, path) {
    return path.split(".").reduce(function (acc, key) {
      if (acc === undefined || acc === null) return undefined;
      return acc[key];
    }, obj);
  }

  function setPath(obj, path, value) {
    var keys = path.split(".");
    var last = keys.pop();
    var target = keys.reduce(function (acc, key) {
      return acc[key];
    }, obj);
    target[last] = value;
  }

  function toast(message) {
    var el = document.getElementById("editToast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-open");
    window.clearTimeout(el._t);
    el._t = window.setTimeout(function () {
      el.classList.remove("is-open");
    }, 2600);
  }

  function persist() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      var ok = C.save();
      if (!ok && !warnedQuota) {
        warnedQuota = true;
        toast("저장 공간이 부족합니다. 사진은 이번 화면에서만 미리 보입니다.");
      }
    }, 350);
  }

  /* ---------- build the dock ---------- */

  var dock = document.createElement("div");
  dock.className = "edit-dock";
  dock.id = "editDock";
  dock.hidden = true;
  dock.innerHTML =
    '<div class="edit-dock-head">' +
    '<span class="edit-dot"></span>' +
    '<span class="edit-label" id="editLabel">편집할 곳을 눌러 주세요</span>' +
    "</div>" +
    '<div class="edit-dock-body">' +
    '<div class="edit-group" id="editSize" role="group" aria-label="글자 크기">' +
    '<button type="button" data-size="S" aria-label="작게">S</button>' +
    '<button type="button" data-size="M" aria-label="보통">M</button>' +
    '<button type="button" data-size="L" aria-label="크게">L</button>' +
    "</div>" +
    '<div class="edit-group" id="editAlign" role="group" aria-label="정렬">' +
    '<button type="button" data-align="left" aria-label="왼쪽">←</button>' +
    '<button type="button" data-align="center" aria-label="가운데">↔</button>' +
    '<button type="button" data-align="right" aria-label="오른쪽">→</button>' +
    "</div>" +
    '<button type="button" class="edit-btn" id="editPhoto">사진 바꾸기</button>' +
    '<button type="button" class="edit-btn edit-btn--add" id="editAdd">+ 사진 추가</button>' +
    '<button type="button" class="edit-btn" id="editReset">처음으로</button>' +
    '<button type="button" class="edit-btn" id="editExport">JSON 내보내기</button>' +
    "</div>" +
    '<p class="edit-notice" id="editNotice" hidden></p>' +
    '<button type="button" class="edit-btn edit-btn--primary edit-dock-done" id="editDone">완료</button>';
  document.body.appendChild(dock);

  var toastEl = document.createElement("div");
  toastEl.className = "edit-toast";
  toastEl.id = "editToast";
  document.body.appendChild(toastEl);

  var label = document.getElementById("editLabel");
  var sizeGroup = document.getElementById("editSize");
  var alignGroup = document.getElementById("editAlign");
  var photoBtn = document.getElementById("editPhoto");
  var addBtn = document.getElementById("editAdd");
  var noticeEl = document.getElementById("editNotice");

  // a local draft made against an older published version can hide newer text
  if (noticeEl && C.savedIsStale()) {
    noticeEl.textContent =
      "이 브라우저에 예전 수정본이 남아 있어 게시된 최신 내용이 가려져 있을 수 있어요. 게시본을 보려면 [처음으로]를 누르세요.";
    noticeEl.hidden = false;
  }

  /* ---------- edit mode switch ---------- */

  function setEditing(next) {
    editing = next;
    document.body.classList.toggle("is-editing", editing);
    dock.hidden = !editing;
    var btn = document.getElementById("editBtn");
    if (btn) btn.setAttribute("aria-pressed", editing ? "true" : "false");
    if (editing) {
      label.textContent = "편집할 곳을 눌러 주세요";
      toast("편집 모드 — 글자를 눌러 고치고, 아래에서 크기·정렬을 바꿔 보세요.");
      if (noticeEl && C.savedIsStale()) noticeEl.hidden = false;
    } else {
      select(null);
      persist();
    }
    syncMasonryAdd();
  }

  function select(el) {
    all(".is-selected").forEach(function (node) {
      node.classList.remove("is-selected");
      if (node.getAttribute("contenteditable") === "true") {
        node.removeAttribute("contenteditable");
      }
    });
    selected = el;
    if (!el) {
      label.textContent = "편집할 곳을 눌러 주세요";
      syncControls(null);
      return;
    }
    el.classList.add("is-selected");
    if (document.activeElement !== el) clearSelection();
    label.textContent = describe(el);
    syncControls(el);
  }

  function describe(el) {
    if (el.classList.contains("masonry-item")) return "사진 · 캡션은 아래 글자를 눌러 주세요";
    if (el.id === "heroPortrait") return "첫 화면 사진";
    var text = (el.textContent || "").trim().replace(/\s+/g, " ");
    if (text.length > 26) text = text.slice(0, 26) + "…";
    return text || "텍스트";
  }

  /* ---------- size & alignment ---------- */

  function styleGroupOf(el) {
    if (!el) return null;
    var host = el.closest("[data-style-group]");
    if (!host) return null;
    var path = host.getAttribute("data-style-group");
    return { path: path, target: getPath(C.get(), path) };
  }

  function syncControls(el) {
    var group = styleGroupOf(el);
    var style = group && group.target;
    var hasStyle = !!(style && typeof style === "object");
    var hasPhoto = !!(el && (el.classList.contains("masonry-item") || el.id === "heroPortrait"));

    all("button", sizeGroup).forEach(function (b) {
      b.disabled = !hasStyle;
      b.classList.toggle("is-active", hasStyle && (style.size || "M") === b.getAttribute("data-size"));
    });
    all("button", alignGroup).forEach(function (b) {
      b.disabled = !hasStyle;
      b.classList.toggle("is-active", hasStyle && (style.align || "left") === b.getAttribute("data-align"));
    });

    photoBtn.disabled = !hasPhoto;
    photoBtn.textContent = el && el.id === "heroPortrait" ? "히어로 사진 바꾸기" : "사진 바꾸기";

    var albumIndex = albumIndexOf(selected);
    addBtn.disabled = albumIndex === null;
    addBtn.title = albumIndex === null
      ? "앨범을 연 뒤 사진을 추가할 수 있어요"
      : "이 앨범 끝에 사진을 추가합니다";
  }

  /* Which album is the person working in: the one they selected, or the
     detail view that is open. */
  function albumIndexOf(el) {
    if (el) {
      var own = parseInt(el.getAttribute("data-album"), 10);
      if (!isNaN(own)) return own;
    }
    var album = window.FamilyArchive && window.FamilyArchive.openedAlbum
      ? window.FamilyArchive.openedAlbum()
      : null;
    if (!album) return null;
    var albums = C.get().albums;
    for (var i = 0; i < albums.length; i++) {
      if (albums[i].id === album.id) return i;
    }
    return null;
  }

  /* A photo added today should read like the album it joins: the month of
     its newest dated photo, or this month when the album has none yet. */
  function defaultPhotoDate(albumIndex) {
    var album = C.get().albums[albumIndex];
    if (album && album.photos) {
      for (var i = album.photos.length - 1; i >= 0; i--) {
        if (album.photos[i].date) return album.photos[i].date;
      }
    }
    var now = new Date();
    return now.getFullYear() + " · " + ("0" + (now.getMonth() + 1)).slice(-2);
  }

  function applyStyleClass(el, style) {
    el.classList.remove("sz-s", "sz-m", "sz-l", "al-left", "al-center", "al-right");
    el.classList.add("sz-" + (style.size || "M").toLowerCase());
    el.classList.add("al-" + (style.align || "left").toLowerCase());
  }

  function setStyle(kind, value) {
    if (!selected) return;
    var group = styleGroupOf(selected);
    if (!group || typeof group.target !== "object") return;
    group.target[kind] = value;

    // reflect on every element that shares this style group
    all("[data-style-group='" + group.path + "']").forEach(function (node) {
      applyStyleClass(node, group.target);
    });

    if (group.path === "site.section") {
      all(".section-title").forEach(function (node) {
        applyStyleClass(node, group.target);
      });
    }
    if (group.path === "site.notes") {
      all(".note-title").forEach(function (node) {
        applyStyleClass(node, group.target);
      });
    }
    if (group.path === "site.hero") {
      var hero = document.getElementById("hero");
      if (hero) applyStyleClass(hero, group.target);
      var marquee = $(".marquee");
      if (marquee) marquee.classList.toggle("is-centered", group.target.align === "center");
    }

    syncControls(selected);
    persist();
  }

  function clearSelection() {
    var sel = window.getSelection();
    if (sel && sel.removeAllRanges) sel.removeAllRanges();
  }

  sizeGroup.addEventListener("click", function (event) {
    var b = event.target.closest("button[data-size]");
    if (!b || b.disabled) return;
    clearSelection();
    setStyle("size", b.getAttribute("data-size"));
  });

  alignGroup.addEventListener("click", function (event) {
    var b = event.target.closest("button[data-align]");
    if (!b || b.disabled) return;
    clearSelection();
    setStyle("align", b.getAttribute("data-align"));
  });

  /* ---------- text editing ---------- */

  function beginText(el) {
    if (!el || !el.hasAttribute("data-path")) return;
    el.setAttribute("contenteditable", "true");
    el.setAttribute("spellcheck", "false");
    el.focus({ preventScroll: true });

    // caret at the end, not a full selection (a full selection looks like a highlight block)
    var range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function commitText(el) {
    var path = el.getAttribute("data-path");
    if (!path) return;
    var value = el.innerText.replace(/\u00a0/g, " ").replace(/\s+$/, "");
    setPath(C.get(), path, value);

    if (path === "site.marquee") {
      all(".marquee-item").forEach(function (item) {
        item.textContent = value + "\u00a0";
      });
    }
    persist();
  }

  document.addEventListener(
    "click",
    function (event) {
      if (!editing) return;
      if (event.target.closest(".edit-dock, .edit-modal, .mobile-menu")) return;
      if (event.target.closest(".topbar") && !event.target.closest("[data-path]")) return;

      var textEl = event.target.closest("[data-path]");
      var photoEl = event.target.closest(".masonry-item, #heroPortrait");
      var styleEl = event.target.closest("[data-style-group]");

      if (!textEl && !photoEl && !styleEl) return;

      event.preventDefault();
      event.stopPropagation();

      if (textEl) {
        select(textEl);
        beginText(textEl);
        return;
      }
      if (photoEl) {
        select(photoEl);
        return;
      }
      select(styleEl);
    },
    true
  );

  document.addEventListener(
    "focusout",
    function (event) {
      var el = event.target;
      if (el && el.getAttribute && el.getAttribute("contenteditable") === "true") {
        commitText(el);
      }
    },
    true
  );

  document.addEventListener("keydown", function (event) {
    if (!editing) return;
    var el = document.activeElement;
    if (!el || el.getAttribute("contenteditable") !== "true") return;
    if (event.key === "Escape") {
      el.blur();
    }
    if (event.key === "Enter" && !event.shiftKey && el.tagName !== "P") {
      // single line fields finish on Enter; multi-line ones keep Shift+Enter
      var multiline = el.classList.contains("detail-note") || el.classList.contains("note-text") ||
        el.classList.contains("about-statement") || el.classList.contains("about-bio");
      if (!multiline) {
        event.preventDefault();
        el.blur();
      }
    }
  });

  /* ---------- photos ---------- */

  var fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.className = "edit-file";
  fileInput.tabIndex = -1;
  fileInput.setAttribute("aria-hidden", "true");
  document.body.appendChild(fileInput);

  var photoTarget = null;

  function readImage(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1400;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        done(canvas.toDataURL("image/jpeg", 0.82), canvas.width, canvas.height);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  photoBtn.addEventListener("click", function () {
    if (!selected) return;
    if (selected.id === "heroPortrait") {
      photoTarget = { hero: true };
    } else {
      var album = parseInt(selected.getAttribute("data-album"), 10);
      var photo = parseInt(selected.getAttribute("data-photo"), 10);
      if (isNaN(album) || isNaN(photo)) return;
      photoTarget = { album: album, photo: photo };
    }
    fileInput.value = "";
    fileInput.click();
  });

  addBtn.addEventListener("click", function () {
    openAddPicker(albumIndexOf(selected));
  });

  function openAddPicker(albumIndex) {
    if (albumIndex === null || albumIndex === undefined || isNaN(albumIndex)) return;
    photoTarget = { album: albumIndex, add: true };
    fileInput.value = "";
    fileInput.click();
  }

  /* In edit mode the album view ends with a visible "+ 사진 추가" tile, so the
     way to add a photo is on the page itself, not only in the dock. */
  var addTile = document.createElement("button");
  addTile.type = "button";
  addTile.className = "masonry-add";
  addTile.id = "masonryAdd";
  addTile.innerHTML =
    '<span class="masonry-add-plus" aria-hidden="true">+</span><span>사진 추가</span>';
  addTile.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();
    openAddPicker(albumIndexOf(null));
  });

  function syncMasonryAdd() {
    var grid = document.getElementById("masonryGrid");
    if (!grid) return;
    var onDetail =
      window.FamilyArchive && window.FamilyArchive.currentView
        ? window.FamilyArchive.currentView() === "detail"
        : false;
    var placed = document.getElementById("masonryAdd");
    if (editing && onDetail) {
      if (!placed || !placed.isConnected) grid.appendChild(addTile);
    } else if (placed && placed.isConnected) {
      placed.parentNode.removeChild(placed);
    }
  }

  var gridHost = document.getElementById("masonryGrid");
  if (gridHost && window.MutationObserver) {
    new MutationObserver(function () {
      if (editing) syncMasonryAdd();
    }).observe(gridHost, { childList: true });
  }

  window.addEventListener("hashchange", function () {
    syncMasonryAdd();
  });

  fileInput.addEventListener("change", function () {
    var file = fileInput.files && fileInput.files[0];
    // keep the job: reading the file finishes later, after photoTarget is cleared
    var job = photoTarget;
    if (!file || !job) return;
    photoTarget = null;

    readImage(file, function (dataUrl, w, h) {
      var content = C.get();

      if (job.hero) {
        content.site.heroImage = dataUrl;
        var heroImg = $("#heroPortrait img");
        if (heroImg) heroImg.src = dataUrl;
        toast("히어로 사진을 바꿨습니다 (이 브라우저에만 저장).");
      } else if (job.add) {
        var album = content.albums[job.album];
        album.photos.push({
          src: dataUrl,
          cap: "새 사진",
          w: w,
          h: h,
          date: defaultPhotoDate(job.album),
          size: "M"
        });
        if (!album.cover) album.cover = dataUrl;
        toast("사진을 추가했습니다. 날짜와 캡션을 눌러 고칠 수 있어요.");
        window.FA.grid();
        if (window.FamilyArchive.currentView() === "detail") {
          window.FA.go("album/" + album.id);
        }
      } else {
        var photo = content.albums[job.album].photos[job.photo];
        photo.src = dataUrl;
        photo.w = w;
        photo.h = h;
        var imgEl = $(".masonry-item[data-photo='" + job.photo + "'] img");
        if (imgEl) {
          imgEl.src = dataUrl;
          imgEl.setAttribute("width", w);
          imgEl.setAttribute("height", h);
        }
        toast("사진을 바꿨습니다 (이 브라우저에만 저장).");
      }
      persist();
    });
  });

  /* ---------- reset / export ---------- */

  document.getElementById("editReset").addEventListener("click", function () {
    if (!window.confirm("이 브라우저에서 고친 내용을 모두 지우고 처음 상태로 돌아갑니다. 계속할까요?")) return;
    C.reset();
    select(null);
    window.FA.render();
    syncMasonryAdd();
    if (noticeEl) noticeEl.hidden = true;
    toast("처음 상태로 되돌렸습니다.");
  });

  var modal = document.createElement("div");
  modal.className = "edit-modal";
  modal.id = "editModal";
  modal.hidden = true;
  modal.innerHTML =
    '<div class="edit-modal-box" role="dialog" aria-modal="true" aria-label="수정본 JSON">' +
    '<h2>수정본 JSON</h2>' +
    '<p>이 내용을 복사해 피클에게 보내면 사이트에 영구 반영됩니다.</p>' +
    '<textarea id="editJson" readonly spellcheck="false"></textarea>' +
    '<div class="edit-modal-actions">' +
    '<button type="button" class="edit-btn" id="editCopy">복사</button>' +
    '<button type="button" class="edit-btn" id="editDownload">파일로 저장</button>' +
    '<button type="button" class="edit-btn edit-btn--primary" id="editClose">닫기</button>' +
    "</div>" +
    "</div>";
  document.body.appendChild(modal);

  document.getElementById("editExport").addEventListener("click", function () {
    document.getElementById("editJson").value = C.exportJSON();
    modal.hidden = false;
  });

  document.getElementById("editClose").addEventListener("click", function () {
    modal.hidden = true;
  });

  modal.addEventListener("click", function (event) {
    if (event.target === modal) modal.hidden = true;
  });

  document.getElementById("editCopy").addEventListener("click", function () {
    var area = document.getElementById("editJson");
    area.select();
    var done = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(area.value).then(
        function () { toast("JSON을 복사했습니다."); },
        function () { document.execCommand("copy"); toast("JSON을 복사했습니다."); }
      );
      done = true;
    }
    if (!done) {
      document.execCommand("copy");
      toast("JSON을 복사했습니다.");
    }
  });

  document.getElementById("editDownload").addEventListener("click", function () {
    var blob = new Blob([C.exportJSON()], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "family-archive-content.json";
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast("JSON 파일을 내려받았습니다.");
  });

  /* ---------- header toggle ---------- */

  var editBtn = document.getElementById("editBtn");
  if (editBtn) {
    editBtn.addEventListener("click", function () {
      setEditing(!editing);
    });
  }

  var menuEditBtn = document.getElementById("menuEdit");
  if (menuEditBtn) {
    menuEditBtn.addEventListener("click", function () {
      setEditing(true);
    });
  }

  document.getElementById("editDone").addEventListener("click", function () {
    setEditing(false);
    toast("저장했습니다. 이 브라우저에 계속 남아 있습니다.");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && editing && !document.activeElement.hasAttribute("contenteditable")) {
      if (!modal.hidden) {
        modal.hidden = true;
        return;
      }
      setEditing(false);
    }
  });

  /* ---------- hero image from saved content ---------- */

  var savedHero = C.get().site.heroImage;
  if (savedHero) {
    var heroImg = $("#heroPortrait img");
    if (heroImg) heroImg.src = savedHero;
  }

  // if the model was saved earlier, the page shows the saved version already
  if (C.hasSaved() && editBtn) {
    editBtn.classList.add("has-saved");
    editBtn.title = "이 브라우저에 저장된 수정본이 있습니다";
  }

  syncControls(null);
  syncMasonryAdd();
})();
