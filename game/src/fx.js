// Motion and juice. Personality: Playful — ease-out-back is the signature
// curve, cards anticipate (lift), fly in an arc, squash on landing; damage
// numbers pop with overshoot; the flood sweeps. Ambient layer: drifting
// spray particles over the river at all times.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};
  FG.EASE_BACK = 'cubic-bezier(.34,1.56,.64,1)';   // signature, ~15% overshoot
  FG.EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
  FG.EASE_IN = 'cubic-bezier(.55,0,.85,.36)';

  var layer = null, canvas = null, ctx = null, particles = [], rafId = null;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  FG.fxInit = function (stageEl) {
    layer = document.createElement('div');
    layer.className = 'fx-layer';
    canvas = document.createElement('canvas');
    canvas.width = 1280; canvas.height = 800;
    layer.appendChild(canvas);
    stageEl.appendChild(layer);
    ctx = canvas.getContext('2d');
    if (!reduced) ambientLoop();
  };

  function spawn(n, opts) {
    for (var i = 0; i < n; i++) {
      particles.push({
        x: opts.x + (Math.random() - 0.5) * (opts.spreadX || 40),
        y: opts.y + (Math.random() - 0.5) * (opts.spreadY || 20),
        vx: (Math.random() - 0.5) * (opts.speed || 3) + (opts.vx || 0),
        vy: (Math.random() - 0.7) * (opts.speed || 3) + (opts.vy || 0),
        life: 1, decay: 0.008 + Math.random() * 0.02,
        size: (opts.size || 4) * (0.5 + Math.random()),
        color: opts.colors[Math.floor(Math.random() * opts.colors.length)],
        grav: opts.grav == null ? 0.08 : opts.grav,
        shape: opts.shape || 'circle'
      });
    }
    if (!rafId) tick();
  }
  function tick() {
    rafId = requestAnimationFrame(tick);
    ctx.clearRect(0, 0, 1280, 800);
    particles = particles.filter(function (p) { return p.life > 0; });
    particles.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.x * 0.05);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    if (!particles.length && reduced) { cancelAnimationFrame(rafId); rafId = null; }
  }
  // Ambient river spray: a few slow motes, always alive, never distracting.
  function ambientLoop() {
    setInterval(function () {
      if (particles.length < 90)
        spawn(2, { x: Math.random() * 1280, y: 780, spreadX: 10, speed: 0.4, vy: -0.7,
                   size: 2.4, grav: -0.004, colors: ['#7dd3fc', '#bae6fd', '#e0f2fe'] });
    }, 420);
  }

  FG.fxSplash = function (x, y, big) {
    spawn(big ? 90 : 26, { x: x, y: y, spreadX: big ? 300 : 70, speed: big ? 7 : 4,
      vy: -2.5, size: 4.5, colors: ['#38bdf8', '#7dd3fc', '#e0f2fe', '#ffffff'] });
  };
  FG.fxConfetti = function () {
    [240, 640, 1040].forEach(function (x) {
      spawn(70, { x: x, y: 120, spreadX: 160, speed: 5, vy: 1, size: 7, grav: 0.12,
        shape: 'rect', colors: ['#2fae5f', '#f97316', '#38bdf8', '#facc15', '#e879f9'] });
    });
  };
  FG.fxEmbers = function (x, y) {
    spawn(20, { x: x, y: y, spreadX: 60, speed: 2.4, vy: -1.6, size: 3.4, grav: -0.02,
      colors: ['#f97316', '#fdba74', '#facc15'] });
  };

  // Floating combat text: rises, overshoots in scale, fades.
  FG.fxFloater = function (x, y, text, cls) {
    var el = document.createElement('div');
    el.className = 'floater ' + (cls || '');
    el.textContent = text;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    layer.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('go'); });
    setTimeout(function () { el.remove(); }, 1250);
  };

  FG.fxShake = function (stageEl, big) {
    if (reduced) return;
    stageEl.classList.remove('shake', 'shake-big');
    void stageEl.offsetWidth;
    stageEl.classList.add(big ? 'shake-big' : 'shake');
    setTimeout(function () { stageEl.classList.remove('shake', 'shake-big'); }, 480);
  };

  // Fly a ghost of the played card from hand to bank along an arc, then squash.
  FG.fxFlyCard = function (fromRect, toRect, cardEl, stageRect, done) {
    if (reduced || !fromRect || !toRect) { if (done) done(); return; }
    var ghost = cardEl.cloneNode(true);
    ghost.className += ' flying-card';
    var sx = fromRect.left - stageRect.left, sy = fromRect.top - stageRect.top;
    var tx = toRect.left - stageRect.left, ty = toRect.top - stageRect.top;
    ghost.style.left = sx + 'px'; ghost.style.top = sy + 'px';
    ghost.style.width = fromRect.width + 'px'; ghost.style.height = fromRect.height + 'px';
    layer.appendChild(ghost);
    var midX = (sx + tx) / 2, midY = Math.min(sy, ty) - 90; // arc, never a straight line
    var anim = ghost.animate([
      { transform: 'translate(0,0) scale(1.06) rotate(-2deg)' },
      { transform: 'translate(' + (midX - sx) + 'px,' + (midY - sy) + 'px) scale(0.82) rotate(3deg)', offset: 0.55 },
      { transform: 'translate(' + (tx - sx) + 'px,' + (ty - sy) + 'px) scale(0.62) rotate(0deg)' }
    ], { duration: 340, easing: FG.EASE_OUT, fill: 'forwards' });
    anim.onfinish = function () {
      ghost.animate([
        { transform: 'translate(' + (tx - sx) + 'px,' + (ty - sy) + 'px) scale(0.62,0.5)' },
        { transform: 'translate(' + (tx - sx) + 'px,' + (ty - sy) + 'px) scale(0.62,0.62)' }
      ], { duration: 160, easing: FG.EASE_BACK, fill: 'forwards' }).onfinish = function () {
        ghost.remove(); if (done) done();
      };
    };
  };
})();
