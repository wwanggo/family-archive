/* ============================================================
   FAMILY ARCHIVE · games.js
   Two small canvas games, one cabinet at a time.
     01 Brick Breaker  — paddle + ball, 6 stages of bricks
     02 Picnic Run     — jump the stones, duck the branches
   Keyboard on desktop, touch/drag on phones.
   ============================================================ */

(function () {
  "use strict";

  var playView = document.getElementById("view-play");
  if (!playView) return;

  /* ---------- small helpers ---------- */

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function rand(lo, hi) {
    return lo + Math.random() * (hi - lo);
  }

  function readStore(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (e) {}
  }

  function fitCanvas(canvas, wrap, logicalW, logicalH) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    var cw = Math.round(rect.width * dpr);
    var ch = Math.round(rect.height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    var ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(canvas.width / logicalW, 0, 0, canvas.height / logicalH, 0, 0);
    return true;
  }

  /* ---------- 8-bit-ish sound kit ---------- */

  function SoundKit(storeKey) {
    this.key = storeKey;
    this.on = readStore(storeKey, "on") !== "off";
    this.ctx = null;
  }

  SoundKit.prototype.audio = function () {
    if (!this.on) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      try { this.ctx.resume(); } catch (e) {}
    }
    return this.ctx;
  };

  SoundKit.prototype.tone = function (freq, dur, vol, delay, type) {
    var ac = this.audio();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  };

  SoundKit.prototype.toggle = function () {
    this.on = !this.on;
    writeStore(this.key, this.on ? "on" : "off");
    return this.on;
  };

  /* ============================================================
     01 · BRICK BREAKER
     ============================================================ */

  function BrickBreaker() {
    this.W = 480;
    this.H = 640;
    this.PAD = 12;
    this.PADDLE_W = 78;
    this.PADDLE_H = 10;
    this.PADDLE_Y = this.H - 54;
    this.BALL_R = 6;
    this.COLS = 9;
    this.ROWS = 6;
    this.BRICK_TOP = 112;
    this.BRICK_INSET = 12;
    this.BRICK_GAP = 4;
    this.BRICK_H = 18;

    this.wrap = document.getElementById("bbWrap");
    this.canvas = document.getElementById("bbCanvas");
    this.ctx = this.canvas.getContext("2d");

    this.overlay = document.getElementById("bbOverlay");
    this.ovKicker = document.getElementById("bbOvKicker");
    this.ovTitle = document.getElementById("bbOvTitle");
    this.ovNote = document.getElementById("bbOvNote");
    this.ovBtn = document.getElementById("bbOvBtn");
    this.serveHint = document.getElementById("bbServeHint");
    this.hudScore = document.getElementById("bbScore");
    this.hudBest = document.getElementById("bbBest");
    this.hudStage = document.getElementById("bbStage");
    this.hudBalls = document.getElementById("bbBalls");
    this.soundBtn = document.getElementById("bbSoundBtn");
    this.pauseBtn = document.getElementById("bbPauseBtn");

    this.sound = new SoundKit("fa.bb.sound");
    this.state = "ready";
    this.score = 0;
    this.stage = 1;
    this.balls = 3;
    this.best = parseInt(readStore("fa.bb.best", "0"), 10) || 0;
    this.bricks = [];
    this.particles = [];
    this.paddleX = this.W / 2;
    this.ball = { x: this.W / 2, y: this.PADDLE_Y - this.BALL_R - 1, vx: 0, vy: 0 };
    this.keys = { left: false, right: false };
    this.raf = 0;
    this.lastT = 0;
    this.looping = false;
    this.dragging = false;
    this.resizeObserver = null;

    this.bind();
    this.syncSound();
    this.hud();
    this.buildBricks();
  }

  BrickBreaker.prototype.bind = function () {
    var self = this;

    this.ovBtn.addEventListener("click", function () {
      if (self.state === "paused") {
        self.resume();
      } else if (self.state === "clear") {
        self.nextStage();
      } else {
        self.start();
      }
    });

    this.soundBtn.addEventListener("click", function () {
      self.sound.toggle();
      self.syncSound();
      if (self.sound.on) self.sound.tone(720, 0.05, 0.04);
    });

    this.pauseBtn.addEventListener("click", function () {
      self.togglePause();
    });

    /* pointer: drag anywhere on the board to move the paddle, tap to launch */
    var move = function (clientX) {
      var rect = self.wrap.getBoundingClientRect();
      if (!rect.width) return;
      var x = ((clientX - rect.left) / rect.width) * self.W;
      self.paddleX = clamp(x, self.PAD + self.PADDLE_W / 2, self.W - self.PAD - self.PADDLE_W / 2);
      if (self.state === "serve") self.ball.x = self.paddleX;
    };

    this.wrap.addEventListener("pointerdown", function (event) {
      if (self.state === "ready" || self.state === "over" || self.state === "clear" || self.state === "paused") return;
      self.dragging = true;
      move(event.clientX);
      if (self.state === "serve") self.launch();
      if (self.wrap.setPointerCapture) {
        try { self.wrap.setPointerCapture(event.pointerId); } catch (e) {}
      }
      event.preventDefault();
    });

    this.wrap.addEventListener("pointermove", function (event) {
      if (!self.dragging) return;
      move(event.clientX);
      event.preventDefault();
    });

    var stopDrag = function () { self.dragging = false; };
    this.wrap.addEventListener("pointerup", stopDrag);
    this.wrap.addEventListener("pointercancel", stopDrag);
    this.wrap.addEventListener("lostpointercapture", stopDrag);

    document.addEventListener("keydown", function (event) {
      if (!self.isLive()) return;
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        self.keys.left = true;
        event.preventDefault();
      } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
        self.keys.right = true;
        event.preventDefault();
      } else if (event.key === " " || event.key === "Spacebar") {
        if (self.state === "serve") self.launch();
        event.preventDefault();
      } else if (event.key === "p" || event.key === "P") {
        self.togglePause();
      }
    });

    document.addEventListener("keyup", function (event) {
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") self.keys.left = false;
      if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") self.keys.right = false;
    });

    window.addEventListener("resize", function () {
      if (self.isLive()) self.fit();
    });

    if (window.ResizeObserver) {
      this.resizeObserver = new ResizeObserver(function () {
        if (self.isLive()) {
          self.fit();
          self.draw();
        }
      });
      this.resizeObserver.observe(this.wrap);
    }
  };

  BrickBreaker.prototype.isLive = function () {
    return playView.classList.contains("is-open") &&
      document.getElementById("gameBreakout").classList.contains("is-open");
  };

  BrickBreaker.prototype.syncSound = function () {
    this.soundBtn.textContent = this.sound.on ? "Sound on" : "Sound off";
    this.soundBtn.setAttribute("aria-pressed", this.sound.on ? "true" : "false");
  };

  BrickBreaker.prototype.hud = function () {
    this.hudScore.textContent = String(this.score);
    this.hudBest.textContent = String(this.best);
    this.hudStage.textContent = this.stage < 10 ? "0" + this.stage : String(this.stage);
    this.hudBalls.textContent = String(this.balls);
    this.pauseBtn.textContent = this.state === "paused" ? "Resume" : "Pause";
  };

  BrickBreaker.prototype.showOverlay = function (kicker, title, note, btn) {
    this.ovKicker.textContent = kicker;
    this.ovTitle.innerHTML = title;
    this.ovNote.textContent = note;
    this.ovBtn.textContent = btn;
    this.overlay.classList.add("is-open");
  };

  BrickBreaker.prototype.hideOverlay = function () {
    this.overlay.classList.remove("is-open");
  };

  BrickBreaker.prototype.buildBricks = function () {
    var bricks = [];
    var fieldW = this.W - this.PAD * 2;
    var bw = (fieldW - this.BRICK_INSET * 2 - this.BRICK_GAP * (this.COLS - 1)) / this.COLS;
    var colors = ["#c0472f", "#c87a33", "#b99a3c", "#6f8a4a", "#4f7d78", "#8a6d99"];

    for (var r = 0; r < this.ROWS; r++) {
      for (var c = 0; c < this.COLS; c++) {
        var tough = this.stage >= 2 && r <= 1 && (r + c) % 3 === 0;
        bricks.push({
          x: this.PAD + this.BRICK_INSET + c * (bw + this.BRICK_GAP),
          y: this.BRICK_TOP + r * (this.BRICK_H + this.BRICK_GAP),
          w: bw,
          h: this.BRICK_H,
          hp: tough ? 2 : 1,
          maxHp: tough ? 2 : 1,
          color: colors[r % colors.length]
        });
      }
    }
    this.bricks = bricks;
  };

  BrickBreaker.prototype.ballSpeed = function () {
    return Math.min(310 + (this.stage - 1) * 22, 505);
  };

  BrickBreaker.prototype.serveBall = function () {
    this.state = "serve";
    this.ball.x = this.paddleX;
    this.ball.y = this.PADDLE_Y - this.BALL_R - 1;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.serveHint.hidden = false;
    this.hud();
  };

  BrickBreaker.prototype.launch = function () {
    if (this.state !== "serve") return;
    var speed = this.ballSpeed();
    var angle = rand(-0.6, 0.6);
    this.ball.vx = Math.sin(angle) * speed;
    this.ball.vy = -Math.cos(angle) * speed;
    this.state = "running";
    this.serveHint.hidden = true;
    this.sound.tone(520, 0.06, 0.045);
    this.hud();
  };

  BrickBreaker.prototype.start = function () {
    this.score = 0;
    this.stage = 1;
    this.balls = 3;
    this.particles = [];
    this.paddleX = this.W / 2;
    this.buildBricks();
    this.hideOverlay();
    this.serveBall();
    this.ensureLoop();
    this.draw();
  };

  BrickBreaker.prototype.nextStage = function () {
    this.stage += 1;
    this.balls = Math.min(this.balls + 1, 5);
    this.particles = [];
    this.buildBricks();
    this.hideOverlay();
    this.serveBall();
    this.hud();
  };

  BrickBreaker.prototype.gameOver = function () {
    this.state = "over";
    this.serveHint.hidden = true;
    if (this.score > this.best) {
      this.best = this.score;
      writeStore("fa.bb.best", this.best);
    }
    this.hud();
    this.showOverlay(
      "Game over",
      "Nice<br />try",
      "점수 " + this.score + " · 최고 " + this.best + "\n한 판 더 해 볼까요?",
      "Play again"
    );
    this.sound.tone(300, 0.12, 0.05);
    this.sound.tone(200, 0.18, 0.05, 0.12);
  };

  BrickBreaker.prototype.togglePause = function () {
    if (this.state === "running" || this.state === "serve") {
      this.state = "paused";
      this.pauseBtn.textContent = "Resume";
      this.showOverlay("Paused", "Take<br />a breath", "잠시 멈췄습니다.", "Resume");
    } else if (this.state === "paused") {
      this.resume();
    }
  };

  BrickBreaker.prototype.resume = function () {
    this.hideOverlay();
    this.state = this.ball.vx || this.ball.vy ? "running" : "serve";
    this.pauseBtn.textContent = "Pause";
    this.hud();
  };

  BrickBreaker.prototype.particlesAt = function (x, y, color, count) {
    for (var i = 0; i < count; i++) {
      this.particles.push({
        x: x,
        y: y,
        vx: rand(-90, 90),
        vy: rand(-110, 40),
        s: rand(2, 4.5),
        life: 0.5,
        max: 0.5,
        color: color
      });
    }
  };

  BrickBreaker.prototype.update = function (dt) {
    var i, p;

    for (i = 0; i < this.particles.length; i++) {
      p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    this.particles = this.particles.filter(function (item) { return item.life > 0; });

    if (this.state !== "running") return;

    /* paddle by keyboard */
    var px = 0;
    if (this.keys.left) px -= 1;
    if (this.keys.right) px += 1;
    if (px) {
      this.paddleX = clamp(
        this.paddleX + px * 520 * dt,
        this.PAD + this.PADDLE_W / 2,
        this.W - this.PAD - this.PADDLE_W / 2
      );
    }

    /* ball, in small steps so it cannot tunnel through bricks */
    var speed = Math.sqrt(this.ball.vx * this.ball.vx + this.ball.vy * this.ball.vy) || 1;
    var steps = clamp(Math.ceil((speed * dt) / (this.BALL_R * 0.7)), 1, 12);
    var sdt = dt / steps;

    for (var s = 0; s < steps; s++) {
      this.ball.x += this.ball.vx * sdt;
      this.ball.y += this.ball.vy * sdt;

      /* walls */
      if (this.ball.x - this.BALL_R < this.PAD) {
        this.ball.x = this.PAD + this.BALL_R;
        this.ball.vx = Math.abs(this.ball.vx);
        this.sound.tone(440, 0.03, 0.025);
      } else if (this.ball.x + this.BALL_R > this.W - this.PAD) {
        this.ball.x = this.W - this.PAD - this.BALL_R;
        this.ball.vx = -Math.abs(this.ball.vx);
        this.sound.tone(440, 0.03, 0.025);
      }
      if (this.ball.y - this.BALL_R < this.PAD) {
        this.ball.y = this.PAD + this.BALL_R;
        this.ball.vy = Math.abs(this.ball.vy);
        this.sound.tone(440, 0.03, 0.025);
      }

      /* paddle */
      if (this.ball.vy > 0 &&
          this.ball.y + this.BALL_R >= this.PADDLE_Y &&
          this.ball.y - this.BALL_R <= this.PADDLE_Y + this.PADDLE_H &&
          this.ball.x >= this.paddleX - this.PADDLE_W / 2 - this.BALL_R &&
          this.ball.x <= this.paddleX + this.PADDLE_W / 2 + this.BALL_R) {
        this.ball.y = this.PADDLE_Y - this.BALL_R;
        var offset = clamp((this.ball.x - this.paddleX) / (this.PADDLE_W / 2), -1, 1);
        var newSpeed = Math.min(speed * 1.006 + 4, 620);
        this.ball.vx = offset * newSpeed * 0.86;
        this.ball.vy = -Math.sqrt(Math.max(newSpeed * newSpeed - this.ball.vx * this.ball.vx, 1));
        this.sound.tone(340, 0.05, 0.04);
      }

      /* bricks */
      for (i = 0; i < this.bricks.length; i++) {
        var b = this.bricks[i];
        if (b.hp <= 0) continue;
        if (this.ball.x + this.BALL_R < b.x || this.ball.x - this.BALL_R > b.x + b.w ||
            this.ball.y + this.BALL_R < b.y || this.ball.y - this.BALL_R > b.y + b.h) {
          continue;
        }
        var overlapX = Math.min(this.ball.x + this.BALL_R - b.x, b.x + b.w - (this.ball.x - this.BALL_R));
        var overlapY = Math.min(this.ball.y + this.BALL_R - b.y, b.y + b.h - (this.ball.y - this.BALL_R));
        if (overlapX < overlapY) {
          this.ball.vx = -this.ball.vx;
          this.ball.x += this.ball.vx > 0 ? overlapX : -overlapX;
        } else {
          this.ball.vy = -this.ball.vy;
          this.ball.y += this.ball.vy > 0 ? overlapY : -overlapY;
        }
        b.hp -= 1;
        this.score += b.hp > 0 ? 5 : 10;
        this.particlesAt(this.ball.x, this.ball.y, b.color, b.hp > 0 ? 4 : 8);
        this.sound.tone(b.hp > 0 ? 560 : 760, 0.04, 0.035);
        this.hud();
        break;
      }

      /* lost */
      if (this.ball.y - this.BALL_R > this.H) {
        this.balls -= 1;
        this.hud();
        if (this.balls <= 0) {
          this.gameOver();
          return;
        }
        this.sound.tone(220, 0.1, 0.04);
        this.serveBall();
        return;
      }
    }

    /* stage cleared */
    var left = 0;
    for (i = 0; i < this.bricks.length; i++) if (this.bricks[i].hp > 0) left++;
    if (!left) {
      this.state = "clear";
      this.sound.tone(660, 0.09, 0.05);
      this.sound.tone(880, 0.11, 0.05, 0.1);
      this.showOverlay(
        "Stage " + (this.stage < 10 ? "0" + this.stage : this.stage) + " clear",
        "Clean<br />sweep",
        "다음 단계로 넘어갑니다.\n공 하나를 더 챙겼습니다.",
        "Next stage"
      );
    }
  };

  BrickBreaker.prototype.draw = function () {
    var ctx = this.ctx;
    var W = this.W;
    var H = this.H;
    var PAD = this.PAD;
    if (!ctx || !this.canvas.width) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#faf7f0";
    ctx.fillRect(0, 0, W, H);

    /* faint paper grid */
    ctx.strokeStyle = "rgba(17,17,17,0.045)";
    ctx.lineWidth = 1;
    for (var gy = PAD; gy < H; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(PAD, gy);
      ctx.lineTo(W - PAD, gy);
      ctx.stroke();
    }

    /* frame */
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2;
    ctx.strokeRect(PAD - 2, PAD - 2, W - (PAD - 2) * 2, H - (PAD - 2) * 2);

    /* bricks */
    for (var i = 0; i < this.bricks.length; i++) {
      var b = this.bricks[i];
      if (b.hp <= 0) continue;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(b.x, b.y, b.w, 2);
      if (b.hp < b.maxHp) {
        ctx.fillStyle = "rgba(0,0,0,0.32)";
        ctx.fillRect(b.x + b.w * 0.28, b.y + 2, 1.5, b.h - 4);
        ctx.fillRect(b.x + b.w * 0.62, b.y + 1, 1.5, b.h - 3);
      }
    }

    /* particles */
    for (i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    ctx.globalAlpha = 1;

    /* paddle */
    ctx.fillStyle = "#111111";
    ctx.fillRect(this.paddleX - this.PADDLE_W / 2, this.PADDLE_Y, this.PADDLE_W, this.PADDLE_H);
    ctx.fillStyle = "#d92b1c";
    ctx.fillRect(this.paddleX - 6, this.PADDLE_Y, 12, this.PADDLE_H);

    /* ball */
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = "#d92b1c";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#111111";
    ctx.stroke();
  };

  BrickBreaker.prototype.fit = function () {
    if (fitCanvas(this.canvas, this.wrap, this.W, this.H)) this.draw();
  };

  BrickBreaker.prototype.ensureLoop = function () {
    if (this.looping) return;
    this.looping = true;
    this.lastT = 0;

    var self = this;
    var step = function (now) {
      if (!self.looping) return;
      if (!self.lastT) self.lastT = now;
      var dt = Math.min((now - self.lastT) / 1000, 0.032);
      self.lastT = now;
      self.update(dt);
      self.draw();
      self.raf = window.requestAnimationFrame(step);
    };
    this.raf = window.requestAnimationFrame(step);
  };

  BrickBreaker.prototype.stopLoop = function () {
    this.looping = false;
    if (this.raf) window.cancelAnimationFrame(this.raf);
    this.raf = 0;
  };

  BrickBreaker.prototype.enter = function () {
    var self = this;
    this.fit();
    this.ensureLoop();
    window.requestAnimationFrame(function () { self.fit(); });
  };

  BrickBreaker.prototype.leave = function () {
    this.stopLoop();
    this.dragging = false;
    this.keys.left = false;
    this.keys.right = false;
  };

  /* ============================================================
     02 · PICNIC RUN
     ============================================================ */

  function PicnicRun() {
    this.W = 640;
    this.H = 480;
    this.GROUND = 384;

    this.wrap = document.getElementById("runWrap");
    this.canvas = document.getElementById("runCanvas");
    this.ctx = this.canvas.getContext("2d");

    this.overlay = document.getElementById("runOverlay");
    this.ovKicker = document.getElementById("runOvKicker");
    this.ovTitle = document.getElementById("runOvTitle");
    this.ovNote = document.getElementById("runOvNote");
    this.ovBtn = document.getElementById("runOvBtn");
    this.hudScore = document.getElementById("runScore");
    this.hudBest = document.getElementById("runBest");
    this.hudLevel = document.getElementById("runLevel");
    this.soundBtn = document.getElementById("runSoundBtn");
    this.pauseBtn = document.getElementById("runPauseBtn");

    this.sound = new SoundKit("fa.run.sound");
    this.state = "ready";
    this.best = parseInt(readStore("fa.run.best", "0"), 10) || 0;
    this.dist = 0;
    this.speed = 250;
    this.obstacles = [];
    this.spawnIn = 1.2;
    this.time = 0;
    this.runPhase = 0;
    this.player = { x: 112, feet: this.GROUND, vy: 0, ducking: false, onGround: true };
    this.keys = { duck: false };
    this.raf = 0;
    this.lastT = 0;
    this.looping = false;
    this.resizeObserver = null;

    this.bind();
    this.syncSound();
    this.hud();
  }

  PicnicRun.prototype.bind = function () {
    var self = this;

    this.ovBtn.addEventListener("click", function () {
      if (self.state === "paused") self.resume();
      else self.start();
    });

    this.soundBtn.addEventListener("click", function () {
      self.sound.toggle();
      self.syncSound();
      if (self.sound.on) self.sound.tone(720, 0.05, 0.04);
    });

    this.pauseBtn.addEventListener("click", function () { self.togglePause(); });

    this.wrap.addEventListener("pointerdown", function (event) {
      if (self.state === "running") self.jump();
      event.preventDefault();
    });

    var jumpBtn = document.getElementById("runJumpBtn");
    var duckBtn = document.getElementById("runDuckBtn");

    jumpBtn.addEventListener("pointerdown", function (event) {
      self.jump();
      event.preventDefault();
    });
    duckBtn.addEventListener("pointerdown", function (event) {
      self.keys.duck = true;
      event.preventDefault();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (name) {
      duckBtn.addEventListener(name, function () { self.keys.duck = false; });
    });

    document.addEventListener("keydown", function (event) {
      if (!self.isLive()) return;
      if (event.key === " " || event.key === "Spacebar" || event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
        if (self.state === "running") self.jump();
        else if (self.state === "ready" || self.state === "over") self.start();
        event.preventDefault();
      } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
        self.keys.duck = true;
        event.preventDefault();
      } else if (event.key === "p" || event.key === "P") {
        self.togglePause();
      }
    });

    document.addEventListener("keyup", function (event) {
      if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") self.keys.duck = false;
    });

    window.addEventListener("resize", function () {
      if (self.isLive()) self.fit();
    });

    if (window.ResizeObserver) {
      this.resizeObserver = new ResizeObserver(function () {
        if (self.isLive()) {
          self.fit();
          self.draw();
        }
      });
      this.resizeObserver.observe(this.wrap);
    }
  };

  PicnicRun.prototype.isLive = function () {
    return playView.classList.contains("is-open") &&
      document.getElementById("gameRun").classList.contains("is-open");
  };

  PicnicRun.prototype.syncSound = function () {
    this.soundBtn.textContent = this.sound.on ? "Sound on" : "Sound off";
    this.soundBtn.setAttribute("aria-pressed", this.sound.on ? "true" : "false");
  };

  PicnicRun.prototype.hud = function () {
    this.hudScore.textContent = String(Math.floor(this.dist / 12));
    this.hudBest.textContent = String(this.best);
    var level = 1 + Math.floor(this.dist / 1200);
    this.hudLevel.textContent = level < 10 ? "0" + level : String(level);
    this.pauseBtn.textContent = this.state === "paused" ? "Resume" : "Pause";
  };

  PicnicRun.prototype.showOverlay = function (kicker, title, note, btn) {
    this.ovKicker.textContent = kicker;
    this.ovTitle.innerHTML = title;
    this.ovNote.textContent = note;
    this.ovBtn.textContent = btn;
    this.overlay.classList.add("is-open");
  };

  PicnicRun.prototype.hideOverlay = function () {
    this.overlay.classList.remove("is-open");
  };

  PicnicRun.prototype.start = function () {
    this.state = "running";
    this.dist = 0;
    this.speed = 250;
    this.obstacles = [];
    this.spawnIn = 1.4;
    this.player = { x: 112, feet: this.GROUND, vy: 0, ducking: false, onGround: true };
    this.keys.duck = false;
    this.hideOverlay();
    this.hud();
    this.ensureLoop();
    this.draw();
  };

  PicnicRun.prototype.jump = function () {
    var p = this.player;
    if (this.state !== "running" || !p.onGround) return;
    p.vy = -560;
    p.onGround = false;
    p.ducking = false;
    this.sound.tone(520, 0.07, 0.045, 0, "triangle");
  };

  PicnicRun.prototype.togglePause = function () {
    if (this.state === "running") {
      this.state = "paused";
      this.showOverlay("Paused", "Take<br />a breath", "잠시 멈췄습니다.", "Resume");
      this.hud();
    } else if (this.state === "paused") {
      this.resume();
    }
  };

  PicnicRun.prototype.resume = function () {
    this.state = "running";
    this.hideOverlay();
    this.hud();
  };

  PicnicRun.prototype.die = function () {
    this.state = "over";
    var score = Math.floor(this.dist / 12);
    if (score > this.best) {
      this.best = score;
      writeStore("fa.run.best", this.best);
    }
    this.hud();
    this.showOverlay(
      "Ouch",
      "Snack<br />break",
      "기록 " + score + " · 최고 " + this.best + "\n다시 달려 볼까요?",
      "Run again"
    );
    this.sound.tone(240, 0.12, 0.05, 0, "triangle");
    this.sound.tone(160, 0.2, 0.05, 0.12, "triangle");
  };

  PicnicRun.prototype.spawn = function () {
    var isBranch = Math.random() < 0.38 && this.dist > 260;
    if (isBranch) {
      this.obstacles.push({
        type: "branch",
        x: this.W + 40,
        w: rand(56, 82),
        top: this.GROUND - 86,
        h: 46
      });
    } else {
      this.obstacles.push({
        type: "stone",
        x: this.W + 40,
        w: rand(26, 40),
        h: rand(24, 34)
      });
    }
  };

  PicnicRun.prototype.hitBox = function () {
    var p = this.player;
    var h = p.ducking && p.onGround ? 28 : 46;
    return { x: p.x - 16, y: p.feet - h, w: 32, h: h };
  };

  PicnicRun.prototype.update = function (dt) {
    this.time += dt;

    if (this.state !== "running") return;

    var p = this.player;
    var level = 1 + Math.floor(this.dist / 1200);
    this.speed = Math.min(250 + (level - 1) * 26, 430);

    this.dist += this.speed * dt;
    this.runPhase += dt * (this.speed / 26);

    /* duck / fast-fall */
    p.ducking = this.keys.duck && p.onGround;
    if (this.keys.duck && !p.onGround) p.vy += 2200 * dt;

    /* gravity */
    p.vy += 1500 * dt;
    p.feet += p.vy * dt;
    if (p.feet >= this.GROUND) {
      if (!p.onGround) this.sound.tone(300, 0.05, 0.03, 0, "triangle");
      p.feet = this.GROUND;
      p.vy = 0;
      p.onGround = true;
    }

    /* obstacles */
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawn();
      var factor = 260 / this.speed;
      this.spawnIn = Math.max(rand(0.82, 1.5) * factor, 0.62);
    }

    var box = this.hitBox();
    var i, ob, hit;

    for (i = this.obstacles.length - 1; i >= 0; i--) {
      ob = this.obstacles[i];
      ob.x -= this.speed * dt;

      if (ob.x + ob.w < -60) {
        this.obstacles.splice(i, 1);
        continue;
      }

      if (ob.type === "stone") {
        hit = box.x < ob.x + ob.w && box.x + box.w > ob.x &&
          box.y + box.h > this.GROUND - ob.h;
      } else {
        hit = box.x < ob.x + ob.w && box.x + box.w > ob.x &&
          box.y < ob.top + ob.h && box.y + box.h > ob.top;
      }

      if (hit) {
        this.die();
        return;
      }
    }

    this.hud();
  };

  PicnicRun.prototype.draw = function () {
    var ctx = this.ctx;
    var W = this.W;
    var H = this.H;
    var G = this.GROUND;
    if (!ctx || !this.canvas.width) return;

    /* sky */
    var sky = ctx.createLinearGradient(0, 0, 0, G);
    sky.addColorStop(0, "#f5efe2");
    sky.addColorStop(0.62, "#e9e9dd");
    sky.addColorStop(1, "#dcdfd2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, G);

    /* sun */
    ctx.beginPath();
    ctx.arc(W - 108, 96, 46, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(232, 198, 150, 0.55)";
    ctx.fill();

    /* far hills (slow parallax) */
    var shift1 = (this.dist * 0.12) % 320;
    var shift2 = (this.dist * 0.28) % 260;
    ctx.fillStyle = "#cbcdb8";
    this.hills(ctx, shift1, G - 26, 70, 320);
    ctx.fillStyle = "#b3b79c";
    this.hills(ctx, shift2, G - 8, 46, 260);

    /* ground */
    ctx.fillStyle = "#d9d2bf";
    ctx.fillRect(0, G, W, H - G);
    ctx.fillStyle = "#c3b99f";
    ctx.fillRect(0, G, W, 4);

    /* grass dashes tied to running speed */
    ctx.fillStyle = "rgba(90, 96, 70, 0.28)";
    var gap = 64;
    var offset = (this.dist * 0.9) % gap;
    for (var x = -offset; x < W; x += gap) {
      ctx.fillRect(x, G + 16, 26, 3);
      ctx.fillRect(x + 34, G + 38, 14, 3);
    }

    /* obstacles */
    for (var i = 0; i < this.obstacles.length; i++) {
      var ob = this.obstacles[i];
      if (ob.type === "stone") {
        ctx.fillStyle = "#8b8574";
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(ob.x, G - ob.h, ob.w, ob.h, [8, 8, 2, 2]);
        } else {
          ctx.rect(ob.x, G - ob.h, ob.w, ob.h);
        }
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(ob.x + 5, G - ob.h + 5, ob.w - 14, 4);
      } else {
        ctx.strokeStyle = "rgba(74, 84, 58, 0.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ob.x + ob.w * 0.55, 0);
        ctx.lineTo(ob.x + ob.w * 0.55, ob.top);
        ctx.stroke();

        ctx.fillStyle = "#5c6b46";
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(ob.x, ob.top, ob.w, ob.h, 10);
        } else {
          ctx.rect(ob.x, ob.top, ob.w, ob.h);
        }
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.16)";
        for (var k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(ob.x + 12 + k * (ob.w / 3), ob.top + 12, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    /* runner */
    this.drawRunner(ctx);

    /* soft vignette */
    var vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(30,26,20,0.12)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  };

  PicnicRun.prototype.hills = function (ctx, shift, baseY, height, span) {
    ctx.beginPath();
    ctx.moveTo(-span, baseY);
    for (var x = -span; x < this.W + span; x += span) {
      var sx = x - shift;
      ctx.quadraticCurveTo(sx + span / 2, baseY - height, sx + span, baseY);
    }
    ctx.lineTo(this.W + span, this.GROUND);
    ctx.lineTo(-span, this.GROUND);
    ctx.closePath();
    ctx.fill();
  };

  PicnicRun.prototype.drawRunner = function (ctx) {
    var p = this.player;
    var x = p.x;
    var feet = p.feet;
    var ducking = p.ducking && p.onGround;
    var bodyH = ducking ? 22 : 30;
    var bodyW = ducking ? 38 : 26;
    var top = feet - (ducking ? 26 : 44);
    var swing = p.onGround && !ducking ? Math.sin(this.runPhase) : 0.4;

    /* legs */
    ctx.strokeStyle = "#1b1a17";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    if (p.onGround && !ducking) {
      ctx.beginPath();
      ctx.moveTo(x - 2, feet - 16);
      ctx.lineTo(x - 10 - swing * 8, feet - 1);
      ctx.moveTo(x + 2, feet - 16);
      ctx.lineTo(x + 10 + swing * 8, feet - 1);
      ctx.stroke();
    } else if (ducking) {
      ctx.beginPath();
      ctx.moveTo(x - 8, feet - 6);
      ctx.lineTo(x + 8, feet - 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x - 2, feet - 20);
      ctx.lineTo(x - 10, feet - 6);
      ctx.moveTo(x + 2, feet - 20);
      ctx.lineTo(x + 12, feet - 12);
      ctx.stroke();
    }

    /* body */
    ctx.fillStyle = "#1b1a17";
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x - bodyW / 2, top, bodyW, bodyH, ducking ? 10 : 9);
    } else {
      ctx.rect(x - bodyW / 2, top, bodyW, bodyH);
    }
    ctx.fill();

    /* scarf (the one red thing) */
    ctx.fillStyle = "#d92b1c";
    ctx.fillRect(x - bodyW / 2, top + 2, bodyW, 4);
    if (!ducking) {
      ctx.beginPath();
      ctx.moveTo(x + bodyW / 2 - 2, top + 4);
      ctx.lineTo(x + bodyW / 2 + 12 + swing * 3, top + 2 + swing * 4);
      ctx.lineTo(x + bodyW / 2 + 10, top + 10 + swing * 3);
      ctx.closePath();
      ctx.fill();
    }

    /* head */
    ctx.beginPath();
    ctx.arc(x + (ducking ? 6 : 1), top - 8, ducking ? 9 : 10, 0, Math.PI * 2);
    ctx.fillStyle = "#1b1a17";
    ctx.fill();
  };

  PicnicRun.prototype.fit = function () {
    if (fitCanvas(this.canvas, this.wrap, this.W, this.H)) this.draw();
  };

  PicnicRun.prototype.ensureLoop = function () {
    if (this.looping) return;
    this.looping = true;
    this.lastT = 0;

    var self = this;
    var step = function (now) {
      if (!self.looping) return;
      if (!self.lastT) self.lastT = now;
      var dt = Math.min((now - self.lastT) / 1000, 0.032);
      self.lastT = now;
      self.update(dt);
      self.draw();
      self.raf = window.requestAnimationFrame(step);
    };
    this.raf = window.requestAnimationFrame(step);
  };

  PicnicRun.prototype.stopLoop = function () {
    this.looping = false;
    if (this.raf) window.cancelAnimationFrame(this.raf);
    this.raf = 0;
  };

  PicnicRun.prototype.enter = function () {
    var self = this;
    this.fit();
    this.ensureLoop();
    window.requestAnimationFrame(function () { self.fit(); });
  };

  PicnicRun.prototype.leave = function () {
    this.stopLoop();
    this.keys.duck = false;
  };

  /* ============================================================
     cabinet switcher
     ============================================================ */

  var bb = new BrickBreaker();
  var run = new PicnicRun();
  var games = { breakout: bb, run: run };
  var active = "breakout";

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".play-tab"));
  var panels = {
    breakout: document.getElementById("gameBreakout"),
    run: document.getElementById("gameRun")
  };

  function activate(name) {
    if (!games[name]) return;
    if (active === name && panels[name].classList.contains("is-open")) {
      games[name].enter();
      return;
    }

    Object.keys(games).forEach(function (key) {
      panels[key].classList.toggle("is-open", key === name);
      var tab = tabs.filter(function (t) { return t.getAttribute("data-game") === key; })[0];
      if (tab) {
        tab.classList.toggle("is-active", key === name);
        tab.setAttribute("aria-selected", key === name ? "true" : "false");
      }
      if (key !== name) games[key].leave();
    });

    active = name;
    games[name].enter();
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activate(tab.getAttribute("data-game"));
    });
  });

  var api = {
    enter: function () {
      if (!playView.classList.contains("is-open")) return;
      activate(active);
    },
    leave: function () {
      bb.leave();
      run.leave();
    }
  };

  if (window.FamilyArchive && window.FamilyArchive.registerGames) {
    window.FamilyArchive.registerGames(api);
  }

  /* the page may already sit on #/play when this file loads */
  if (playView.classList.contains("is-open")) {
    activate(active);
  }
})();
