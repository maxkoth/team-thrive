/* TeamThrive transition study — Broadcast.
   A dynamically inserted script is never deferred, so it can run
   while the page is still being parsed. Wait for the whole body. */
(function(){
  function __boot() {

(function() {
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
    
    if (!document.getElementById('deck-bands')) {
      var bands = document.createElement('div');
      bands.id = 'deck-bands';
      bands.className = 'reset';
      bands.setAttribute('aria-hidden', 'true');
      bands.innerHTML = '<i></i><i></i><i></i><i></i>';
      document.body.appendChild(bands);
    }
  }

  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === cur || busy) return;
    busy = true;
    
    if (!reduced) {
      var bands = document.getElementById('deck-bands');
      if (bands) {
        bands.classList.remove('reset', 'clear');
        /* force the parked position to take before the sweep starts */
        void bands.offsetWidth;
        bands.classList.add('cover');
        setTimeout(function () { bands.classList.remove('cover'); bands.classList.add('clear'); }, 450);
        setTimeout(function () { bands.classList.remove('clear'); bands.classList.add('reset'); }, 950);
      }
    }
    cur = n;
    paint();
    setTimeout(function() { busy = false; }, reduced ? 0 : DUR + 50);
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
