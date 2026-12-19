/* TeamThrive transition study — Ball.
   A dynamically inserted script is never deferred, so it can run
   while the page is still being parsed. Wait for the whole body. */
(function(){
  function __boot() {

(function() {
  /* Five sports, built from one lit-sphere template. The palette is
     pulled well down from the real thing: a bright orange basketball
     and a fluorescent tennis ball are what made the first version look
     like clip art against this page. */
  /* Five sports, drawn once each into a bitmap.

     Everything else was too slow. SVG, CSS gradients and border-radius
     are all re-rasterised when the element carrying them is scaled,
     and this ball is scaled until it covers the screen, so the browser
     was redrawing a full screen of vector art every frame: 29fps
     against the 50 the other variants manage, with the ball alone
     accounting for the whole gap. A canvas is a bitmap, and scaling
     and rotating one is work the GPU does for nothing.

     Two bitmaps rather than one, because the lighting must not turn
     with the ball. The lower canvas is flat colour plus the seams and
     spins; the upper one is the key light, the terminator and the rim
     and never moves. That split is the whole reason it reads as a
     sphere rather than a disc. */
  var TTB = [
    { base:'#E6E3DA', ink:'#17171B',                       /* soccer */
      fills: [], strokes: [],
      /* Hand-written pentagons came out scattered. A real ball is a
         truncated icosahedron: one pentagon in the middle, five around
         it at 72 degrees pointing outwards, and five more past the rim
         that the circle clips into edge pieces. */
      draw: function (g, h) {
        h.poly(g, 100, 100, 30, -90);
        var k, a;
        for (k = 0; k < 5; k++) {
          a = (-90 + k * 72) * Math.PI / 180;
          h.poly(g, 100 + Math.cos(a) * 63, 100 + Math.sin(a) * 63, 25, 90 + k * 72);
        }
        for (k = 0; k < 5; k++) {
          a = (-54 + k * 72) * Math.PI / 180;
          h.poly(g, 100 + Math.cos(a) * 112, 100 + Math.sin(a) * 112, 32, -54 + k * 72);
        }
      } },
    { base:'#A4571F', ink:'#180F05',                       /* basketball */
      fills: [],
      strokes: [{ d:'M100 -10v220', w:7 }, { d:'M-10 100h220', w:7 },
                { d:'M28 18c30 36 30 128 0 164', w:7 },
                { d:'M172 18c-30 36-30 128 0 164', w:7 }] },
    { base:'#AFBD3C', ink:'#F1F0E4',                       /* tennis */
      fills: [],
      strokes: [{ d:'M14 10c34 30 34 150 0 180', w:9 },
                { d:'M186 10c-34 30-34 150 0 180', w:9 }] },
    { base:'#EBE9E2', ink:'#15B8C4',                       /* volleyball */
      fills: [], strokes: [],
      /* Three pairs of bands that meet at two poles, like the lines of
         longitude they are. Rotating one pair three times about the
         centre instead produced a grid: on a real ball the seams
         converge, they do not cross. The axis is tilted so it reads as
         a ball seen from an angle. */
      draw: function (g, h) {
        g.lineWidth = 6.5; g.lineCap = 'round';
        g.save();
        g.translate(100, 100); g.rotate(26 * Math.PI / 180); g.translate(-100, -100);
        /* The two poles sit well outside the circle and are clipped
           away, so the bands read as wrapping round the ball instead
           of converging on it, which looked like a beach ball. */
        [-84, -62, -11, 11, 62, 84].forEach(function (bulge) {
          g.beginPath();
          g.moveTo(100, -26);
          g.quadraticCurveTo(100 + bulge * 1.9, 100, 100, 226);
          g.stroke();
        });
        g.restore();
      } },
    { base:'#ECE9E0', ink:'#9E3028',                       /* baseball */
      fills: [],
      strokes: [{ d:'M44 2c28 36 28 160 0 196', w:6 },
                { d:'M156 2c-28 36-28 160 0 196', w:6 },
                { d:'M58 30l-12 8M58 58l-14 5M58 86l-14 2M58 114l-14-2M58 142l-14-5M58 170l-12-8', w:5 },
                { d:'M142 30l12 8M142 58l14 5M142 86l14 2M142 114l14-2M142 142l14-5M142 170l12-8', w:5 }] }
  ];

  var RES = 900;                       /* each bitmap is drawn once, at this size */
  var surfaces = [];

  var HELP = {
    poly: function (g, cx, cy, r, rotDeg, n) {
      n = n || 5;
      var rot = rotDeg * Math.PI / 180;
      g.beginPath();
      for (var i = 0; i < n; i++) {
        var a = rot + i * 2 * Math.PI / n;
        g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      g.closePath(); g.fill();
    }
  };

  function surface(i) {
    var C = TTB[i];
    var cv = document.createElement('canvas');
    cv.width = cv.height = RES;
    var g = cv.getContext('2d');
    g.scale(RES / 200, RES / 200);

    g.beginPath(); g.arc(100, 100, 100, 0, Math.PI * 2);
    g.fillStyle = C.base; g.fill();
    g.clip();

    g.fillStyle = C.ink; g.strokeStyle = C.ink; g.lineCap = 'round';
    C.fills.forEach(function (d) { g.fill(new Path2D(d)); });
    C.strokes.forEach(function (s) { g.lineWidth = s.w; g.stroke(new Path2D(s.d)); });
    if (C.draw) C.draw(g, HELP);
    return cv;
  }

  function paintLighting(cv) {
    cv.width = cv.height = RES;
    var g = cv.getContext('2d');
    g.scale(RES / 200, RES / 200);
    g.save();
    g.beginPath(); g.arc(100, 100, 100, 0, Math.PI * 2); g.clip();

    /* ambient fill from the light side */
    var fill = g.createRadialGradient(66, 54, 0, 66, 54, 124);
    fill.addColorStop(0,   'rgba(255,255,255,.42)');
    fill.addColorStop(.44, 'rgba(255,255,255,.06)');
    fill.addColorStop(1,   'rgba(255,255,255,0)');
    g.fillStyle = fill; g.fillRect(0, 0, 200, 200);

    /* the terminator: the light falls away towards the lower right */
    var occ = g.createRadialGradient(70, 58, 48, 70, 58, 164);
    occ.addColorStop(0,   'rgba(0,0,0,0)');
    occ.addColorStop(.62, 'rgba(0,0,0,.30)');
    occ.addColorStop(1,   'rgba(0,0,0,.66)');
    g.fillStyle = occ; g.fillRect(0, 0, 200, 200);

    /* specular highlight, squashed into an ellipse and tilted */
    g.save();
    g.translate(68, 56); g.rotate(-26 * Math.PI / 180); g.scale(1, .66);
    var spec = g.createRadialGradient(0, 0, 0, 0, 0, 34);
    spec.addColorStop(0,   'rgba(255,255,255,.58)');
    spec.addColorStop(.58, 'rgba(255,255,255,.11)');
    spec.addColorStop(1,   'rgba(255,255,255,0)');
    g.fillStyle = spec; g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.fill();
    g.restore();
    g.restore();

    /* a sliver of brand green along the shadowed edge, which is what
       ties five different sports to one site */
    g.beginPath();
    g.arc(100, 100, 98.5, 0.18 * Math.PI, 0.74 * Math.PI);
    g.strokeStyle = 'rgba(61,220,151,.62)'; g.lineWidth = 3; g.lineCap = 'round';
    g.stroke();
  }

  window.__ttPaintLighting = paintLighting;

  /* One drawImage per transition, of a bitmap that already exists. */
  window.__ttSetBall = function (i, cv) {
    if (!surfaces[i]) surfaces[i] = surface(i);
    if (cv.width !== RES) { cv.width = cv.height = RES; }
    var g = cv.getContext('2d');
    g.clearRect(0, 0, RES, RES);
    g.drawImage(surfaces[i], 0, 0);
  };

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var GROUPS = [
    { sel: ['#hero', '.hero-fade', '#ticker'], title: '' },
    { sel: ['#demo-video-section'],  title: 'Demo'           },
    { sel: ['#manifesto'],           title: 'Manifesto'      },
    { sel: ['#features'],            title: 'Platform'       },
    { sel: ['#ai-coach'],            title: 'AI Coach'       },
    { sel: ['#roles'],               title: 'Who It Is For'  },
    { sel: ['#sport-vid-crossfade'], title: 'Every Sport'    },
    { sel: ['#foundation'],          title: 'Why TeamThrive' },
    { sel: ['#waitlist'],            title: 'Get The App'    },
    { sel: ['#app-screens'],         title: 'Inside The App' },
    { sel: ['#footer'],              title: ''               }
  ];

  /* ---- build the slides out of the existing sections ------------- */
  var slides = [];
  GROUPS.forEach(function(g) {
    var els = g.sel.map(function(q) { return document.querySelector(q); })
                   .filter(Boolean);
    if (!els.length) return;

    var slide  = document.createElement('div');
    var scroll = document.createElement('div');
    slide.className  = 'slide';
    scroll.className = 'slide-scroll';
    slide.setAttribute('data-title', g.title);
    els[0].parentNode.insertBefore(slide, els[0]);
    els.forEach(function(el) { scroll.appendChild(el); });
    slide.appendChild(scroll);

    /* a slide must be opaque or the one behind shows through */
    var bg = getComputedStyle(els[0]).backgroundColor;
    if (!bg || bg === 'transparent' || /rgba\(0,\s*0,\s*0,\s*0\)/.test(bg)) {
      bg = getComputedStyle(document.body).backgroundColor || '#0B0B0D';
    }
    slide.style.background = bg;
    slide.__light = isLight(bg);
    slide.__scroll = scroll;
    slides.push(slide);
  });
  if (slides.length < 2) return;

  function isLight(c) {
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
    if (!m) return false;
    return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) > 150;
  }

  document.documentElement.classList.add('deck');

  /* ---- chrome ---------------------------------------------------- */
  var rail = document.createElement('div');
  rail.id = 'deck-rail';
  slides.forEach(function(s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Go to section ' + (i + 1));
    b.addEventListener('click', function() { go(i); });
    rail.appendChild(b);
  });
  document.body.appendChild(rail);

  var count = document.createElement('div');
  count.id = 'deck-count';
  document.body.appendChild(count);

  var navTitle = document.querySelector('#nav-title span');

  /* ---- state ----------------------------------------------------- */
  var cur = 0, busy = false;
  var DUR = 860;

  function paint() {
    slides.forEach(function(s, i) {
      s.classList.toggle('is-active', i === cur);
      s.classList.toggle('above',     i <  cur);
      if (i !== cur) s.__scroll.scrollTop = 0;
    });
    rail.querySelectorAll('button').forEach(function(b, i) {
      b.setAttribute('aria-current', i === cur ? 'true' : 'false');
    });
    rail.classList.toggle('on-light', !!slides[cur].__light);
    count.textContent = String(cur + 1).padStart(2, '0') + ' / ' +
                        String(slides.length).padStart(2, '0');
    var t = slides[cur].getAttribute('data-title');
    if (navTitle) navTitle.textContent = t || '';
    document.body.classList.toggle('nav-retracted', cur > 0);
    
    if (!document.getElementById('deck-ball-stage')) {
      var stage = document.createElement('div');
      stage.id = 'deck-ball-stage';
      stage.setAttribute('aria-hidden', 'true');
      stage.innerHTML = '<div id="deck-ball-glow"></div>' +
        '<div id="deck-ball">' +
          '<div class="tt-tex"><canvas id="tt-tex-cv"></canvas></div>' +
          '<div class="tt-light"><canvas id="tt-light-cv"></canvas></div>' +
        '</div>';
      document.body.appendChild(stage);
      window.__ttPaintLighting(document.getElementById('tt-light-cv'));
    }
  }

  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === cur || busy) return;
    busy = true;
    
    if (!reduced) {
      var ball = document.getElementById('deck-ball');
      var glow = document.getElementById('deck-ball-glow');
      if (ball) {
        window.__ttSetBall(n % 5, document.getElementById('tt-tex-cv'));
        ball.classList.remove('fly'); void ball.offsetWidth; ball.classList.add('fly');
      }
      if (glow) { glow.classList.remove('fly'); void glow.offsetWidth; glow.classList.add('fly'); }
    }
    cur = n;
    paint();
    setTimeout(function() { busy = false; }, reduced ? 0 : DUR + 40);
  }

  /* ---- input ----------------------------------------------------- */
  /* A slide taller than the window scrolls inside itself first; the
     deck only advances once that inner scroll has run out. */
  function atEdge(dir) {
    var sc = slides[cur].__scroll;
    var slack = sc.scrollHeight - sc.clientHeight;
    if (slack < 4) return true;
    return dir > 0 ? sc.scrollTop >= slack - 2 : sc.scrollTop <= 2;
  }

  var lastWheel = 0;
  window.addEventListener('wheel', function(e) {
    var dir = e.deltaY > 0 ? 1 : -1;
    if (Math.abs(e.deltaY) < 4) return;
    if (!atEdge(dir)) return;              /* let the slide scroll */
    e.preventDefault();
    var now = Date.now();
    if (busy || now - lastWheel < 120) { lastWheel = now; return; }
    lastWheel = now;
    go(cur + dir);
  }, { passive: false });

  var ty = null;
  window.addEventListener('touchstart', function(e) { ty = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', function(e) {
    if (ty === null) return;
    var dy = ty - e.touches[0].clientY;
    if (Math.abs(dy) < 44) return;
    var dir = dy > 0 ? 1 : -1;
    if (!atEdge(dir)) return;
    ty = null;
    go(cur + dir);
  }, { passive: true });
  window.addEventListener('touchend', function() { ty = null; }, { passive: true });

  window.addEventListener('keydown', function(e) {
    var k = e.key;
    if (k === 'ArrowDown' || k === 'PageDown' || k === ' ') { if (atEdge(1))  { e.preventDefault(); go(cur + 1); } }
    else if (k === 'ArrowUp' || k === 'PageUp')             { if (atEdge(-1)) { e.preventDefault(); go(cur - 1); } }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End')  { e.preventDefault(); go(slides.length - 1); }
  });

  /* in-page anchors jump to the slide that holds the target */
  document.addEventListener('click', function(e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var t = document.getElementById(id);
    if (!t) return;
    var s = t.closest('.slide');
    if (!s) return;
    e.preventDefault();
    go(slides.indexOf(s));
  });

  paint();
  window.__deck = { go: go, count: slides.length, at: function() { return cur; } };
})();

  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', __boot);
  else __boot();
})();
