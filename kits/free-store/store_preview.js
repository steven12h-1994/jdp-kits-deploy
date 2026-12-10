/* JDP free-store "This is what lands in your inbox" (Studio, Dec 10 2026).
   Real screenshots of a live customer store (Terragon, a customer already tagged on the JDP Instagram feed):
   home, hoodies, hi-vis, quote. Auto-advancing cross-fade, tap to advance, pauses off-screen. Fills
   #storePreviewBody and shows #storePreview. Images live in /kits/free-store/img/. */
(function () {
  var S = [
    ['img/store_1_home.jpg', 'Their own store, their logo up top'],
    ['img/store_2_hoodies.jpg', 'Every piece shown with their logo, priced at 12 and 144+'],
    ['img/store_3_hivis.jpg', 'Hi-vis, jackets, polos, hats and bags in one place'],
    ['img/store_4_quote.jpg', 'A clean quote to send the boss, with a free proof and no payment now']
  ];
  function go() {
    var wrap = document.getElementById('storePreview'), body = document.getElementById('storePreviewBody');
    if (!wrap || !body) return;
    if (!document.getElementById('jdpSpCss')) {
      var st = document.createElement('style'); st.id = 'jdpSpCss';
      st.textContent = '.jdp-sp{position:relative;border-radius:14px;overflow:hidden;border:1px solid #e3e6ea;background:#fff;box-shadow:0 10px 30px rgba(15,23,42,.08);cursor:pointer}' +
        '.jdp-sp .bar{display:flex;gap:6px;align-items:center;padding:8px 10px;background:#f3f4f6;border-bottom:1px solid #e5e7eb}.jdp-sp .bar i{width:9px;height:9px;border-radius:50%;background:#d1d5db;display:block}' +
        '.jdp-sp .vp{position:relative;aspect-ratio:1265/620;background:#fff}.jdp-sp img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top left;opacity:0;transition:opacity .6s}.jdp-sp img.on{opacity:1}' +
        '.jdp-sp .cap{padding:10px 12px;font-size:14px;line-height:1.35;color:#111827;min-height:2.7em}.jdp-sp .dots{display:flex;gap:6px;padding:0 12px 12px}.jdp-sp .dots b{height:4px;flex:1;border-radius:2px;background:#e5e7eb;transition:background .3s}.jdp-sp .dots b.on{background:#111827}';
      document.head.appendChild(st);
    }
    var box = document.createElement('div'); box.className = 'jdp-sp';
    box.innerHTML = '<div class="bar"><i></i><i></i><i></i></div><div class="vp">' +
      S.map(function (s, i) { return '<img ' + (i ? 'loading="lazy" ' : '') + 'src="' + s[0] + '" alt="' + s[1] + '">'; }).join('') +
      '</div><div class="cap"></div><div class="dots">' + S.map(function () { return '<b></b>'; }).join('') + '</div>';
    body.innerHTML = ''; body.appendChild(box); wrap.classList.add('show');
    var imgs = box.querySelectorAll('img'), dots = box.querySelectorAll('.dots b'), cap = box.querySelector('.cap'), i = -1, vis = true;
    function show(n) { i = n % S.length; for (var k = 0; k < S.length; k++) { imgs[k].classList.toggle('on', k === i); dots[k].classList.toggle('on', k === i); } cap.textContent = S[i][1]; }
    show(0);
    box.addEventListener('click', function () { show(i + 1); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(box);
    setInterval(function () { if (vis && !document.hidden) show(i + 1); }, 3200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
