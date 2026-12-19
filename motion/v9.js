/* TeamThrive transition study — Ball.
   A dynamically inserted script is never deferred, so it can run
   while the page is still being parsed. Wait for the whole body. */
(function(){
  function __boot() {

(function() {
  /* The ball is drawn once per sport into a bitmap, so everything that
     makes it look like an object rather than an icon - the pebbling on
     the leather, the fuzz on the felt, the grooves the seams sit in -
     is paid for a single time and is free on every frame after. */
  var RES  = 1024;                /* bitmap size */
  var BR   = 376;                 /* ball radius within it, leaving room
                                     for the shadow it casts */
  var MID  = RES / 2;

  /* Deterministic, so the same ball is the same ball every time. */
  function rnd(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* Scatter inside the disc, denser where the eye looks first. */
  function speckle(g, n, color, rmin, rmax, seed) {
    var r = rnd(seed);
    g.fillStyle = color;
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r()) * BR * .985;
      g.beginPath();
      g.arc(MID + Math.cos(a) * d, MID + Math.sin(a) * d, rmin + r() * (rmax - rmin), 0, 6.2832);
      g.fill();
    }
  }

  /* A seam is a groove: a dark channel with a lit edge on the side the
     key light is on. One stroke looks drawn, two look moulded. */
  function groove(g, path, w, dark, lite) {
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = dark; g.lineWidth = w;            g.stroke(path);
    g.strokeStyle = lite; g.lineWidth = Math.max(1, w * .34);
    g.translate(-w * .26, -w * .30);                  g.stroke(path);
    g.restore();
  }

  function P(d) { return new Path2D(d); }

  /* Paths are authored in a 0..200 box and scaled to the ball. */
  function box(g) { g.translate(MID - BR, MID - BR); g.scale(BR / 100, BR / 100); }

  var SPORTS = [
    { base: '#E6E3DA',                                   /* soccer */
      paint: function (g) {
        g.save(); box(g);
        g.fillStyle = '#1B1B20';
        pent(g, 100, 100, 30, -90);
        var k, a;
        for (k = 0; k < 5; k++) {
          a = (-90 + k * 72) * Math.PI / 180;
          pent(g, 100 + Math.cos(a) * 63, 100 + Math.sin(a) * 63, 25, 90 + k * 72);
        }
        for (k = 0; k < 5; k++) {
          a = (-54 + k * 72) * Math.PI / 180;
          pent(g, 100 + Math.cos(a) * 112, 100 + Math.sin(a) * 112, 32, -54 + k * 72);
        }
        g.restore();
        speckle(g, 2200, 'rgba(0,0,0,.055)', .6, 1.5, 11);
        speckle(g, 900,  'rgba(255,255,255,.14)', .5, 1.2, 23);
      } },

    { base: '#A4571F',                                   /* basketball */
      paint: function (g) {
        /* pebbled leather first, so the seams sit in it */
        speckle(g, 9000, 'rgba(52,24,6,.34)', .9, 2.1, 5);
        speckle(g, 4200, 'rgba(255,186,122,.13)', .5, 1.3, 17);
        g.save(); box(g);
        var w = 7;
        [ 'M100 -10v220', 'M-10 100h220',
          'M28 18c30 36 30 128 0 164', 'M172 18c-30 36-30 128 0 164'
        ].forEach(function (d) { groove(g, P(d), w, '#190F05', 'rgba(255,190,130,.34)'); });
        g.restore();
      } },

    { base: '#AFBD3C',                                   /* tennis */
      paint: function (g) {
        g.save(); box(g);
        ['M14 10c34 30 34 150 0 180', 'M186 10c-34 30-34 150 0 180']
          .forEach(function (d) { groove(g, P(d), 9, '#EFEEE2', 'rgba(255,255,255,.75)'); });
        g.restore();
        /* felt: fine light fuzz all over, heavier near the edge */
        speckle(g, 14000, 'rgba(226,236,150,.17)', .5, 1.4, 31);
        speckle(g, 5000,  'rgba(74,86,22,.15)',    .5, 1.3, 43);
        fuzz(g, 1600, 'rgba(206,222,128,.40)', 53);
      } },

    { base: '#EBE9E2',                                   /* volleyball */
      paint: function (g) {
        g.save(); box(g);
        g.save();
        g.translate(100, 100); g.rotate(26 * Math.PI / 180); g.translate(-100, -100);
        [-84, -62, -11, 11, 62, 84].forEach(function (b) {
          var p = new Path2D();
          p.moveTo(100, -26); p.quadraticCurveTo(100 + b * 1.9, 100, 100, 226);
          groove(g, p, 6.5, '#108E99', 'rgba(150,236,244,.55)');
        });
        g.restore(); g.restore();
        speckle(g, 2600, 'rgba(0,0,0,.05)', .5, 1.3, 61);
      } },

    { base: '#ECE9E0',                                   /* baseball */
      paint: function (g) {
        g.save(); box(g);
        ['M44 2c28 36 28 160 0 196', 'M156 2c-28 36-28 160 0 196']
          .forEach(function (d) { groove(g, P(d), 3.4, 'rgba(90,86,78,.55)', 'rgba(255,255,255,.5)'); });
        [ 'M58 30l-12 8M58 58l-14 5M58 86l-14 2M58 114l-14-2M58 142l-14-5M58 170l-12-8',
          'M142 30l12 8M142 58l14 5M142 86l14 2M142 114l14-2M142 142l14-5M142 170l12-8'
        ].forEach(function (d) { groove(g, P(d), 5, '#9E3028', 'rgba(255,170,160,.5)'); });
        g.restore();
        speckle(g, 3000, 'rgba(0,0,0,.05)', .5, 1.4, 71);
      } }
  ];

  function pent(g, cx, cy, r, rotDeg) {
    var rot = rotDeg * Math.PI / 180;
    g.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = rot + i * 2 * Math.PI / 5;
      g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
  }

  /* short strokes poking past the edge, which is what reads as felt */
  function fuzz(g, n, color, seed) {
    var r = rnd(seed);
    g.strokeStyle = color; g.lineWidth = 1.1; g.lineCap = 'round';
    g.beginPath();
    for (var i = 0; i < n; i++) {
      var a = r() * Math.PI * 2, d = BR * (.93 + r() * .07), l = 2 + r() * 7;
      g.moveTo(MID + Math.cos(a) * d, MID + Math.sin(a) * d);
      g.lineTo(MID + Math.cos(a) * (d + l), MID + Math.sin(a) * (d + l));
    }
    g.stroke();
  }

  var surfaces = [];

  function surface(i) {
    var S = SPORTS[i];
    var cv = document.createElement('canvas');
    cv.width = cv.height = RES;
    var g = cv.getContext('2d');
    g.save();
    g.beginPath(); g.arc(MID, MID, BR, 0, 6.2832);
    g.fillStyle = S.base; g.fill();
    g.clip();
    S.paint(g);
    g.restore();
    return cv;
  }

  function paintLighting(cv) {
    cv.width = cv.height = RES;
    var g = cv.getContext('2d');

    /* the shadow the ball throws, outside its own edge */
    g.save();
    g.shadowColor = 'rgba(8,10,14,.46)';
    g.shadowBlur = BR * .34;
    g.shadowOffsetY = BR * .12;
    g.beginPath(); g.arc(MID, MID, BR * .995, 0, 6.2832);
    g.fillStyle = 'rgba(0,0,0,.9)'; g.fill();
    g.restore();
    /* punch the disc back out, leaving only the shadow around it */
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(MID, MID, BR, 0, 6.2832); g.fill();
    g.restore();

    g.save();
    g.beginPath(); g.arc(MID, MID, BR, 0, 6.2832); g.clip();

    var kx = MID - BR * .34, ky = MID - BR * .40;   /* the key light */

    var fill = g.createRadialGradient(kx, ky, 0, kx, ky, BR * 1.3);
    fill.addColorStop(0,   'rgba(255,255,255,.40)');
    fill.addColorStop(.42, 'rgba(255,255,255,.05)');
    fill.addColorStop(1,   'rgba(255,255,255,0)');
    g.fillStyle = fill; g.fillRect(0, 0, RES, RES);

    /* the terminator, plus occlusion tight against the far edge */
    var occ = g.createRadialGradient(kx, ky, BR * .48, kx, ky, BR * 1.72);
    occ.addColorStop(0,   'rgba(0,0,0,0)');
    occ.addColorStop(.58, 'rgba(0,0,0,.26)');
    occ.addColorStop(.86, 'rgba(0,0,0,.52)');
    occ.addColorStop(1,   'rgba(0,0,0,.72)');
    g.fillStyle = occ; g.fillRect(0, 0, RES, RES);

    /* specular highlight, squashed and tilted */
    g.save();
    g.translate(MID - BR * .32, MID - BR * .44);
    g.rotate(-26 * Math.PI / 180); g.scale(1, .62);
    var spec = g.createRadialGradient(0, 0, 0, 0, 0, BR * .34);
    spec.addColorStop(0,   'rgba(255,255,255,.62)');
    spec.addColorStop(.52, 'rgba(255,255,255,.12)');
    spec.addColorStop(1,   'rgba(255,255,255,0)');
    g.fillStyle = spec; g.beginPath(); g.arc(0, 0, BR * .34, 0, 6.2832); g.fill();
    g.restore();

    /* fresnel: a thin cold edge opposite the key, which is most of
       what separates a shaded circle from a photographed sphere */
    var fres = g.createRadialGradient(MID, MID, BR * .9, MID, MID, BR);
    fres.addColorStop(0, 'rgba(190,214,228,0)');
    fres.addColorStop(1, 'rgba(190,214,228,.34)');
    g.fillStyle = fres; g.fillRect(0, 0, RES, RES);
    g.restore();

    /* a sliver of brand green along the shadowed edge, which is what
       ties five different sports to one site */
    g.beginPath();
    g.arc(MID, MID, BR - 1.5, .12 * Math.PI, .52 * Math.PI);
    g.strokeStyle = 'rgba(61,220,151,.38)';
    g.lineWidth = BR * .014; g.lineCap = 'round';
    g.stroke();
  }

  window.__ttPaintLighting = paintLighting;

  /* one drawImage of a bitmap that already exists, per transition */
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
    { sel: ['#next'],                title: 'What Is Next'   },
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
  var DUR = 900;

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
      stage.innerHTML = '<div id="deck-ball">' +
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
      if (ball) {
        window.__ttSetBall(n % 5, document.getElementById('tt-tex-cv'));
        ball.classList.remove('fly'); void ball.offsetWidth; ball.classList.add('fly');
      }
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
