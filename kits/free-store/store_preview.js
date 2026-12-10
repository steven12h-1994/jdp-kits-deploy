/* JDP free-store demo v2 (Studio, Dec 10 2026). Phone-first.
   Real phone-width screenshots of the live Just Deals Promotions store (/kits/just-deals-promotions/),
   shown inside a phone frame as a native swipe carousel (CSS scroll-snap; no opacity cross-fades,
   no layout shift, ~180 KB total). Auto-advances every 3.6 s with a smooth scroll, stops for good
   once the visitor touches it, pauses off-screen / in a hidden tab, respects reduced-motion.
   Fills #storePreviewBody and shows #storePreview. Images: /kits/free-store/img/demo_*.webp (585x800). */
(function () {
  var S = [
    ['img/demo_1_home.webp', 'Your own store, with your logo up top'],
    ['img/demo_2_logo.webp', 'Every item already shows your logo'],
    ['img/demo_3_item.webp', 'Tap any item for colours and details'],
    ['img/demo_4_prices.webp', 'Priced at 12, 48 and 144. No chasing quotes'],
    ['img/demo_5_hivis.webp', 'Hi-vis, jackets, hoodies, hats and bags'],
    ['img/demo_6_quote.webp', 'One quote to send the boss. Free proof first']
  ];
  var LIVE = '/kits/just-deals-promotions/';
  function go() {
    var wrap = document.getElementById('storePreview'), body = document.getElementById('storePreviewBody');
    if (!wrap || !body || body.querySelector('.jdp-ph')) return;
    if (!document.getElementById('jdpPhCss')) {
      var st = document.createElement('style'); st.id = 'jdpPhCss';
      st.textContent =
        '.jdp-ph{max-width:280px;margin:0 auto;text-align:center}' +
        '.jdp-ph .fr{position:relative;border-radius:34px;padding:9px;background:#111;box-shadow:0 18px 40px rgba(15,23,42,.18)}' +
        '.jdp-ph .tr{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;border-radius:26px;background:#fff;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}' +
        '.jdp-ph .tr::-webkit-scrollbar{display:none}' +
        '.jdp-ph .sl{flex:0 0 100%;scroll-snap-align:center;scroll-snap-stop:always;aspect-ratio:585/800;background:#f4f4f5}' +
        '.jdp-ph img{display:block;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none;user-select:none}' +
        '.jdp-ph .cap{margin:14px 4px 8px;font-size:15px;font-weight:600;line-height:1.3;color:#111827;min-height:2.6em;display:flex;align-items:center;justify-content:center}' +
        '.jdp-ph .dots{display:flex;gap:7px;justify-content:center;margin-bottom:10px}' +
        '.jdp-ph .dots button{width:8px;height:8px;padding:0;border:0;border-radius:4px;background:#d1d5db;cursor:pointer;transition:width .25s,background .25s}' +
        '.jdp-ph .dots button.on{width:22px;background:#111827}' +
        '.jdp-ph .lk{font-size:13px;color:#6b7280;text-decoration:underline;text-underline-offset:3px}';
      document.head.appendChild(st);
    }
    var box = document.createElement('div'); box.className = 'jdp-ph';
    box.innerHTML = '<div class="fr"><div class="tr" tabindex="0" aria-label="Sample store screens, swipe to browse">' +
      S.map(function (s, i) { return '<div class="sl"><img src="' + s[0] + '" width="585" height="800" decoding="async"' + (i > 1 ? ' loading="lazy"' : '') + ' alt="' + s[1] + '"></div>'; }).join('') +
      '</div></div><div class="cap" aria-live="polite"></div><div class="dots">' +
      S.map(function (s, i) { return '<button type="button" aria-label="Screen ' + (i + 1) + '"></button>'; }).join('') +
      '</div><a class="lk" href="' + LIVE + '" target="_blank" rel="noopener">Open the sample store</a>';
    body.innerHTML = ''; body.appendChild(box); wrap.classList.add('show');
    var tr = box.querySelector('.tr'), cap = box.querySelector('.cap'), dots = box.querySelectorAll('.dots button');
    var cur = -1, vis = true, stopped = false, raf = 0;
    function mark(n) { if (n === cur) return; cur = n; cap.textContent = S[n][1]; for (var k = 0; k < dots.length; k++) dots[k].classList.toggle('on', k === n); }
    function to(n) { tr.scrollTo({ left: n * tr.clientWidth, behavior: 'smooth' }); }
    tr.addEventListener('scroll', function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; mark(Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth))); }); }, { passive: true });
    function stop() { stopped = true; }
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (e) { tr.addEventListener(e, stop, { passive: true }); });
    for (var k = 0; k < dots.length; k++) (function (k) { dots[k].addEventListener('click', function () { stop(); to(k); }); })(k);
    mark(0);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }, { threshold: .4 }).observe(tr);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) stopped = true;
    setInterval(function () { if (!stopped && vis && !document.hidden) to((cur + 1) % S.length); }, 3600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
