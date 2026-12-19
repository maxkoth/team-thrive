/* TeamThrive transition study — Ball.
   A dynamically inserted script is never deferred, so it can run
   while the page is still being parsed. Wait for the whole body. */
(function(){
  function __boot() {

(function() {
  /* Five balls, so the sport changes as you move down the page. Each is
     a flat mark rather than a photograph: it has to read at two per cent
     of its size and at thirty times it. */
  window.__ttBalls = [
    /* soccer */
    '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#F4F4F5"/>' +
    '<path d="M50 18l16 12-6 19H40l-6-19z" fill="#141417"/>' +
    '<path d="M50 4l0 14M19 38l15 11M81 38L66 49M31 82l9-14M69 82l-9-14" stroke="#141417" stroke-width="4" fill="none"/>' +
    '<path d="M14 44l6 20 14 4M86 44l-6 20-14 4M38 96l12-6 12 6" stroke="#141417" stroke-width="4" fill="none"/>' +
    '<circle cx="50" cy="50" r="47" fill="none" stroke="#141417" stroke-width="3"/></svg>',
    /* basketball */
    '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#E8823C"/>' +
    '<path d="M50 1v98M1 50h98" stroke="#141417" stroke-width="4"/>' +
    '<path d="M15 15c20 18 20 52 0 70M85 15c-20 18-20 52 0 70" stroke="#141417" stroke-width="4" fill="none"/>' +
    '<circle cx="50" cy="50" r="47" fill="none" stroke="#141417" stroke-width="3"/></svg>',
    /* tennis */
    '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#D9F24A"/>' +
    '<path d="M11 14c16 14 16 58 0 72M89 14c-16 14-16 58 0 72" stroke="#F4F4F5" stroke-width="5" fill="none"/>' +
    '<circle cx="50" cy="50" r="47" fill="none" stroke="#9BB01F" stroke-width="3"/></svg>',
    /* volleyball */
    '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#F4F4F5"/>' +
    '<path d="M50 1c-14 22-14 46 0 98M8 28c24 6 46 20 62 60M92 28c-24 6-46 20-62 60" stroke="#15B8C4" stroke-width="4" fill="none"/>' +
    '<circle cx="50" cy="50" r="47" fill="none" stroke="#141417" stroke-width="3"/></svg>',
    /* baseball */
    '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="#F4F4F5"/>' +
    '<path d="M24 9c14 18 14 64 0 82M76 9c-14 18-14 64 0 82" stroke="#D8443C" stroke-width="4" fill="none"/>' +
    '<path d="M30 20l-7 5M30 34l-8 3M30 48l-8 1M30 62l-8-1M30 76l-7-4M70 20l7 5M70 34l8 3M70 48l8 1M70 62l8-1M70 76l7-4" stroke="#D8443C" stroke-width="3"/>' +
    '<circle cx="50" cy="50" r="47" fill="none" stroke="#141417" stroke-width="3"/></svg>'
  ];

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
  var DUR = 760;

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
      stage.innerHTML = '<div id="deck-ball"></div>';
      document.body.appendChild(stage);
    }
  }

  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === cur || busy) return;
    busy = true;
    
    if (!reduced) {
      var ball = document.getElementById('deck-ball');
      if (ball) {
        var BALLS = window.__ttBalls;
        ball.innerHTML = BALLS[n % BALLS.length];
        ball.classList.remove('fly');
        void ball.offsetWidth;
        ball.classList.add('fly');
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
