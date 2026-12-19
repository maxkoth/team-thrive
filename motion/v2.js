/* TeamThrive transition study — Stack.
   A dynamically inserted script is never deferred, so it can run
   while the page is still being parsed. Wait for the whole body. */
(function(){
  function __boot() {

(function() {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SEL = ['#hero','#demo-video-section','#manifesto','#features','#ai-coach',
             '#roles','#sport-vid-crossfade','#next','#foundation','#waitlist',
             '#app-screens','#footer'];

  document.documentElement.classList.add('stack');

  var items = [];
  SEL.forEach(function(q) {
    var el = document.querySelector(q);
    if (!el) return;
    var wrap = document.createElement('div');
    wrap.className = 'stack-item';
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);

    /* each card must be opaque, or you see the one it is covering */
    var bg = getComputedStyle(el).backgroundColor;
    if (!bg || /rgba\(0,\s*0,\s*0,\s*0\)/.test(bg)) {
      bg = getComputedStyle(document.body).backgroundColor || '#0B0B0D';
    }
    wrap.style.background = bg;

    var shade = document.createElement('div');
    shade.className = 'stack-shade';
    wrap.appendChild(shade);
    items.push({ wrap: wrap, shade: shade });
  });
  if (reduced || !items.length) return;

  /* How far the card has been covered, 0 to 1: once it is pinned, the
     amount of it still on screen falls away as the next card rises. */
  var ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight;
    for (var i = 0; i < items.length; i++) {
      var w = items[i].wrap;
      var r = w.getBoundingClientRect();
      var h = r.height || 1;
      /* How much of this card the next one has eaten: zero while its
         foot is still at or below the bottom of the screen, rising to
         one once it is fully covered. */
      var covered = r.bottom >= vh ? 0
        : Math.min(1, (vh - r.bottom) / Math.max(Math.min(h, vh), 1));
      var e = covered * covered;
      w.style.transform = 'scale(' + (1 - e * 0.09).toFixed(4) + ')';
      items[i].shade.style.opacity = (e * 0.62).toFixed(3);
    }
  }
  window.addEventListener('scroll', function() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }, { passive: true });
  window.addEventListener('resize', frame, { passive: true });
  frame();
})();

  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', __boot);
  else __boot();
})();
