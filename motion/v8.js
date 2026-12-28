/* TeamThrive transition study — Will.
   A dynamically inserted script is never deferred, so it can run
   while the page is still being parsed. Wait for the whole body. */
(function(){
  function __boot() {

(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SEL = ['#hero','#app-screens','#demo-video-section','#manifesto','#features',
             '#roles','#ai-coach','#team-strip','#next','#waitlist'];

  var film = document.createElement('div');
  film.id = 'film';

  var first = document.querySelector(SEL[0]);
  if (!first) return;
  first.parentNode.insertBefore(film, first);

  var cells = [];
  SEL.forEach(function (q) {
    var el = document.querySelector(q);
    if (!el) return;
    var cell = document.createElement('div');
    cell.className = 'film-cell';
    /* the hero's companion bits travel with it */
    if (q === '#hero') {
      var extra = [document.querySelector('.hero-fade'), document.getElementById('ticker')];
      cell.appendChild(el);
      extra.forEach(function (x) { if (x) cell.appendChild(x); });
    } else if (q === '#waitlist') {
      /* the footer rides along at the bottom of the download panel
         rather than being given a screen of its own */
      cell.appendChild(el);
      var ft = document.getElementById('footer');
      if (ft) cell.appendChild(ft);
    } else {
      cell.appendChild(el);
    }
    var bg = getComputedStyle(el).backgroundColor;
    if (!bg || /rgba\(0,\s*0,\s*0,\s*0\)/.test(bg)) {
      bg = getComputedStyle(document.body).backgroundColor || '#0B0B0D';
    }
    cell.style.background = bg;
    cell.__light = (function () {
      var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(bg);
      return m ? (0.299*+m[1] + 0.587*+m[2] + 0.114*+m[3]) > 150 : false;
    })();
    film.appendChild(cell);
    cells.push(cell);
  });
  if (cells.length < 2) return;

  document.documentElement.classList.add('film');
  if (reduced) return;

  var rail = document.createElement('div');
  rail.id = 'film-rail';
  cells.forEach(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Go to section ' + (i + 1));
    b.addEventListener('click', function () { commit(i); });
    rail.appendChild(b);
  });
  document.body.appendChild(rail);

  var navTitle = document.querySelector('#nav-title span');
  var TITLES = ['', 'Inside The App', 'Demo', 'Manifesto', 'Platform',
                'Who It Is For', 'Film Room', 'The Team', 'Coming Soon',
                'Get The App'];

  var idx = 0, drag = 0, settling = false;

  /* The chat scrolls and takes typing on its own; the page stays put. */
  function inChat(e) { return !!(e.target && e.target.closest && e.target.closest('#tt-ask .p')); }
  function typing(e) { return !!(e.target && e.target.closest && e.target.closest('input,textarea,select,button,a,video,#tt-ask')); }

  /* One source of truth for the step distance. The cells are sized from
     this too, so a panel is always exactly one step tall. */
  var lastVH = 0;
  function syncVH() {
    var h = window.innerHeight;
    if (Math.abs(h - lastVH) < 2) return false;
    lastVH = h;
    document.documentElement.style.setProperty('--film-vh', h + 'px');
    return true;
  }
  syncVH();
  function vh() { return lastVH; }

  /* The reference site caps how far the rubber band stretches at
     roughly a third of the screen, and fades the panel as it goes. */
  var MAX_DRAG   = function () { return vh() * 0.34; };
  var COMMIT_AT  = function () { return vh() * 0.11; };

  function place(withDrag) {
    var y = -idx * vh() + (withDrag || 0);
    film.style.transform = 'translate3d(0,' + y + 'px,0)';
    var f = Math.min(1, Math.abs(withDrag || 0) / MAX_DRAG());
    var inner = cells[idx].firstElementChild;
    if (inner) inner.style.opacity = String(1 - f * 0.96);
  }

  function chrome() {
    rail.querySelectorAll('button').forEach(function (b, i) {
      b.setAttribute('aria-current', i === idx ? 'true' : 'false');
    });
    rail.classList.toggle('on-light', !!cells[idx].__light);
    if (navTitle) navTitle.textContent = TITLES[idx] || '';
    document.body.classList.toggle('nav-retracted', idx > 0);
  }

  function settle(toIdx) {
    var prev = idx;
    idx = Math.max(0, Math.min(cells.length - 1, toIdx));
    if (idx !== prev) {
      /* A panel taller than the screen scrolls inside itself, so arrive
         at the top going forward and at the bottom coming back, instead
         of wherever it happened to be left. */
      var c = cells[idx];
      c.scrollTop = idx > prev ? 0 : Math.max(0, c.scrollHeight - c.clientHeight);
    }
    drag = 0;
    settling = true;
    film.classList.add('settling');
    place(0);
    chrome();
    cells.forEach(function (c) {
      var inner = c.firstElementChild;
      if (inner) inner.style.opacity = '1';
    });
    clearTimeout(window.__filmT);
    window.__filmT = setTimeout(function () {
      film.classList.remove('settling');
      settling = false;
    }, 450);
  }
  function commit(n) { if (!settling) settle(n); }

  /* A cell taller than the screen scrolls inside itself first. */
  function canScroll(dir) {
    var sc = cells[idx];
    var slack = sc.scrollHeight - sc.clientHeight;
    if (slack < 4) return false;
    return dir > 0 ? sc.scrollTop < slack - 2 : sc.scrollTop > 2;
  }

  var releaseT = null;
  window.addEventListener('wheel', function (e) {
    if (inChat(e)) return;
    var dir = e.deltaY > 0 ? 1 : -1;
    if (canScroll(dir)) return;
    e.preventDefault();
    if (settling) return;

    /* follow the gesture one to one, clamped and resisted at the ends */
    drag -= e.deltaY;
    var cap = MAX_DRAG();
    if ((idx === 0 && drag > 0) || (idx === cells.length - 1 && drag < 0)) drag *= 0.35;
    drag = Math.max(-cap, Math.min(cap, drag));
    place(drag);

    clearTimeout(releaseT);
    releaseT = setTimeout(function () {
      if (Math.abs(drag) > COMMIT_AT()) settle(idx + (drag < 0 ? 1 : -1));
      else settle(idx);
    }, 90);
  }, { passive: false });

  /* Touch. The listener has to be non-passive: a passive one cannot
     stop the browser scrolling the page underneath, so the filmstrip
     and the native scroll both move and the page fights the finger.
     Each gesture decides once, on the first few pixels, whether the
     panel scrolls itself or the strip moves, and keeps that decision
     until the finger lifts. */
  var ty = null, dragging = false;

  window.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1 || inChat(e)) { ty = null; dragging = false; return; }
    ty = e.touches[0].clientY;
    drag = 0;
    dragging = false;
  }, { passive: true });

  window.addEventListener('touchmove', function (e) {
    if (ty === null || settling || e.touches.length !== 1) return;
    var d = e.touches[0].clientY - ty;
    if (!dragging) {
      if (Math.abs(d) < 6) return;                  /* a tap stays a tap */
      if (canScroll(d < 0 ? 1 : -1)) { ty = null; return; }  /* the panel scrolls */
      dragging = true;
      ty = e.touches[0].clientY;                    /* measure the drag from here */
      d = 0;
    }
    e.preventDefault();
    var cap = MAX_DRAG();
    if ((idx === 0 && d > 0) || (idx === cells.length - 1 && d < 0)) d *= 0.35;
    drag = Math.max(-cap, Math.min(cap, d));
    place(drag);
  }, { passive: false });

  function endTouch() {
    ty = null;
    if (!dragging) { drag = 0; return; }
    dragging = false;
    if (Math.abs(drag) > COMMIT_AT()) settle(idx + (drag < 0 ? 1 : -1));
    else settle(idx);
  }
  window.addEventListener('touchend', endTouch, { passive: true });
  window.addEventListener('touchcancel', endTouch, { passive: true });

  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (typing(e) && (k === ' ' || inChat(e) || /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName))) return;
    if (k === 'ArrowDown' || k === 'PageDown' || k === ' ') { if (!canScroll(1))  { e.preventDefault(); commit(idx + 1); } }
    else if (k === 'ArrowUp' || k === 'PageUp')             { if (!canScroll(-1)) { e.preventDefault(); commit(idx - 1); } }
    else if (k === 'Home') { e.preventDefault(); commit(0); }
    else if (k === 'End')  { e.preventDefault(); commit(cells.length - 1); }
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var t = id && document.getElementById(id);
    if (!t) return;
    var cell = t.closest('.film-cell');
    if (!cell) return;
    e.preventDefault();
    commit(cells.indexOf(cell));
  });

  /* iOS fires resize when the address bar slides away mid-scroll, so
     re-measure only once the gesture is over. */
  var resizeT = null;
  function onResize() {
    if (dragging || settling) { clearTimeout(resizeT); resizeT = setTimeout(onResize, 120); return; }
    syncVH();
    place(0);
  }
  window.addEventListener('resize', function () {
    clearTimeout(resizeT); resizeT = setTimeout(onResize, 120);
  }, { passive: true });
  window.addEventListener('orientationchange', function () {
    clearTimeout(resizeT); resizeT = setTimeout(onResize, 250);
  }, { passive: true });

  /* A link such as index.html#waitlist opens on that panel. */
  var want = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (want && want.closest('.film-cell')) idx = Math.max(0, cells.indexOf(want.closest('.film-cell')));
  window.scrollTo(0, 0);
  place(0); chrome();
  window.__film = { go: commit, at: function () { return idx; }, count: cells.length,
                    y: function () { return film.style.transform; } };
})();

  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', __boot);
  else __boot();
})();
