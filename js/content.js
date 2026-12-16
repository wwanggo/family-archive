/* ============================================================
   FAMILY ARCHIVE · content.js
   All editable copy in one place. The browser Edit mode reads
   and writes this model, keeps the user's version in
   localStorage, and can export it as JSON.
   ============================================================ */

(function () {
  "use strict";

  var DEFAULT_CONTENT = {
    site: {
      brand: "© Family Archive",
      topline: "Family archive · since 2026",
      locate: "Located in Seoul",
      tagline: "Family · Travel · Everyday",
      marquee: "Our Family Archive —",
      albumsTitle: "Albums",
      albumsLede: "다섯 개의 방. 사진을 누르면 크게 볼 수 있습니다.",
      notesTitle: "Notes",
      notesLede: "사진에 담지 못한 문장들.",
      playTitle: "Play",
      playLede: "가족이 같이 하려고 만든 작은 게임 둘. 폰에서는 손가락으로, PC에서는 키보드로.",
      aboutStatement: "멀리 있는 가족에게도\n하루가 그대로 전해지면 좋겠습니다.",
      aboutBio:
        "계절이 바뀔 때마다 찍은 사진과, 그날의 짧은 메모를 모아 둡니다.\n" +
        "잘 찍힌 사진보다 초점이 조금 나간 사진이 더 오래 남더군요.",
      aboutList: [
        ["Albums", "바다 · 물 · 방 · 식탁 · 거리"],
        ["Notes", "사진에 담지 못한 문장"],
        ["Play", "같이 하려고 만든 게임 둘"]
      ],
      hero: { size: "M", align: "center" },
      section: { size: "M", align: "left" },
      notes: { size: "M", align: "left" }
    },

    albums: [
      {
        id: "sea-horizon",
        cat: "SEA & HORIZON",
        title: "Sea & Horizon",
        date: "2026 · Summer",
        cover: "img/albums/sea-horizon/p01.jpg",
        note:
          "여름의 마지막 빛을 따라간 자리.\n" +
          "바다는 늘 같은 곳에 있었고, 우리는 그 앞에서 조금씩 자랐습니다.",
        size: "M",
        align: "left",
        photos: [
          { src: "img/albums/sea-horizon/p01.jpg", cap: "손을 놓지 않은 채로, 해가 지는 쪽", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/sea-horizon/p02.jpg", cap: "절벽 끝에서 오래 서 있던 아이", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/sea-horizon/p03.jpg", cap: "사진을 찍는 사람도 사진이 된다", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/sea-horizon/p04.jpg", cap: "평상에 마주 앉아, 아무 말 없이", w: 788, h: 1400, size: "M" }
        ]
      },
      {
        id: "water-sun",
        cat: "WATER & SUN",
        title: "Water & Sun",
        date: "2026 · Summer",
        cover: "img/albums/water-sun/p01.jpg",
        note:
          "수영복이 마르지 않는 하루.\n" +
          "아이는 물에서, 어른은 그 웃음에서 힘을 뺐습니다.",
        size: "M",
        align: "left",
        photos: [
          { src: "img/albums/water-sun/p01.jpg", cap: "물 밖으로 나오기 싫은 얼굴", w: 1400, h: 1050, size: "M" },
          { src: "img/albums/water-sun/p02.jpg", cap: "흐린 날에도 물은 파랬다", w: 1400, h: 1050, size: "M" },
          { src: "img/albums/water-sun/p03.jpg", cap: "모래성은 다음 파도까지", w: 1400, h: 1050, size: "M" }
        ]
      },
      {
        id: "blue-rooms",
        cat: "BLUE ROOMS",
        title: "Blue Rooms",
        date: "2026 · Summer",
        cover: "img/albums/blue-rooms/p01.jpg",
        note:
          "물빛이 만든 방들.\n" +
          "수조 앞에서, 밤의 공원에서, 창가에서 — 하루가 푸르게 남았습니다.",
        size: "M",
        align: "left",
        photos: [
          { src: "img/albums/blue-rooms/p01.jpg", cap: "고래상어가 지나갈 때까지", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/blue-rooms/p02.jpg", cap: "천장까지 바다인 복도", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/blue-rooms/p03.jpg", cap: "공원의 불빛 아래에서 읽는 책", w: 788, h: 1400, size: "M" },
          { src: "img/albums/blue-rooms/p04.jpg", cap: "바다가 걸린 방, 소리만 남기고", w: 1195, h: 692, size: "M" }
        ]
      },
      {
        id: "table-bowls",
        cat: "TABLE & BOWLS",
        title: "Table & Bowls",
        date: "2026 · Autumn",
        cover: "img/albums/table-bowls/p01.jpg",
        note:
          "여행의 기억은 대개 냄새와 온도로 남습니다.\n" +
          "그릇 하나, 면 한 가닥에 그날의 공기가 묻어 있습니다.",
        size: "M",
        align: "left",
        photos: [
          { src: "img/albums/table-bowls/p01.jpg", cap: "한 그릇 앞에서 말수가 줄어든다", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/table-bowls/p02.jpg", cap: "김이 오르는 동안이 제일 좋다", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/table-bowls/p03.jpg", cap: "초록을 한 번 더", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/table-bowls/p04.jpg", cap: "여행지에서 산 것들의 자리", w: 1050, h: 1400, size: "M" }
        ]
      },
      {
        id: "street-gallery",
        cat: "STREET & GALLERY",
        title: "Street & Gallery",
        date: "2026 · Summer",
        cover: "img/albums/street-gallery/p01.jpg",
        note:
          "모르는 골목을 걷고, 전시장에서 오래 서 있었습니다.\n" +
          "걷는 동안의 대화가 제일 오래 남습니다.",
        size: "M",
        align: "left",
        photos: [
          { src: "img/albums/street-gallery/p01.jpg", cap: "낮은 담장, 높은 하늘", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/street-gallery/p02.jpg", cap: "가게 앞에서 잠깐 멈춘 손", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/street-gallery/p03.jpg", cap: "붉은 협곡을 손잡고 건너는 법", w: 1050, h: 1400, size: "M" },
          { src: "img/albums/street-gallery/p04.jpg", cap: "마음에 든 것을 찍어 두는 사람", w: 788, h: 1400, size: "M" },
          { src: "img/albums/street-gallery/p05.jpg", cap: "내리막에서만 보이는 표정", w: 788, h: 1400, size: "M" }
        ]
      }
    ],

    notes: [
      {
        date: "2026 · 12 · 16",
        title: "사진을 다시 고르며",
        text: "스무 장을 골랐다. 잘 찍힌 사진보다, 그날의 공기가 남아 있는 사진을 먼저 집었다.",
        tag: "ARCHIVE"
      },
      {
        date: "2026 · 12 · 02",
        title: "평상 위의 오후",
        text: "바다 쪽으로 등을 돌리고 앉아 있으면 파도 소리만 남는다. 아이도 그걸 알고 있었던 것 같다.",
        tag: "SEA"
      },
      {
        date: "2026 · 11 · 18",
        title: "수조 앞에서",
        text: "고래상어가 지나가는 동안 아무도 말하지 않았다. 그 침묵이 제일 좋았다.",
        tag: "WATER"
      },
      {
        date: "2026 · 10 · 30",
        title: "한 그릇의 온도",
        text: "여행에서 남는 건 결국 온도다. 김이 오르는 그릇 하나가 하루를 다 설명한다.",
        tag: "TABLE"
      },
      {
        date: "2026 · 09 · 21",
        title: "골목의 속도",
        text: "지도 없이 걷던 골목에서 아이가 먼저 멈춰 서서 가게를 가리켰다. 그 손가락 끝을 아직 기억한다.",
        tag: "STREET"
      },
      {
        date: "2026 · 08 · 08",
        title: "흐린 날의 풀",
        text: "해가 없어도 물은 파랬다. 아이는 끝까지 나오지 않겠다고 했다.",
        tag: "WATER"
      }
    ]
  };

  var KEY = "fa.content.v1";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function isPlainObject(value) {
    return value && typeof value === "object" && !Array.isArray(value);
  }

  function merge(base, override) {
    if (Array.isArray(base)) {
      return Array.isArray(override) ? override : base;
    }
    if (isPlainObject(base)) {
      var out = {};
      Object.keys(base).forEach(function (key) {
        out[key] = merge(base[key], isPlainObject(override) ? override[key] : undefined);
      });
      if (isPlainObject(override)) {
        Object.keys(override).forEach(function (key) {
          if (!(key in out)) out[key] = override[key];
        });
      }
      return out;
    }
    return override === undefined ? base : override;
  }

  var current = clone(DEFAULT_CONTENT);
  var saved = null;

  try {
    saved = window.localStorage.getItem(KEY);
  } catch (e) {
    saved = null;
  }

  if (saved) {
    try {
      current = merge(DEFAULT_CONTENT, JSON.parse(saved));
    } catch (e) {
      current = clone(DEFAULT_CONTENT);
    }
  }

  function get() {
    return current;
  }

  function save(next) {
    if (next) current = next;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(current));
      return true;
    } catch (e) {
      return false;
    }
  }

  function reset() {
    try {
      window.localStorage.removeItem(KEY);
    } catch (e) {}
    current = clone(DEFAULT_CONTENT);
  }

  function hasSaved() {
    try {
      return !!window.localStorage.getItem(KEY);
    } catch (e) {
      return false;
    }
  }

  function exportJSON() {
    return JSON.stringify(current, null, 2);
  }

  window.FAContent = {
    defaults: DEFAULT_CONTENT,
    get: get,
    save: save,
    reset: reset,
    hasSaved: hasSaved,
    exportJSON: exportJSON,
    key: KEY
  };
})();
