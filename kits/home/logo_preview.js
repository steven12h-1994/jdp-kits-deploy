/* JDP free-store live logo preview -- "We found your logo ✓" (Studio, Dec 10 2026)
   The page calls window.JDP_FS_logoPreview(domain, el) when a work email is entered. We ask
   /kits/_api/logo.php for the logo on that company's website, knock out a white background, and draw it on
   the left chest of a real Vault hoodie photo from our catalogue (same placement the company stores use).
   Light logos go on navy, everything else on heather grey. Nothing is found / anything fails -> do nothing.
   All images are same-origin, so the canvas never taints. */
(function () {
  function api() { return window.JDP_LOGO_API || '/kits/_api/logo.php?d='; }
  var IMG = '/kits/_catalog/img/';
  var G = { light: 'vault__navy.jpg', dark: 'vault__athleticgreyheather.jpg' };
  var CHEST = { cx: 60.07, cy: 34.52, wf: 9.68 };            // catalogue "vault" left-chest place
  var CROP = { x: 0.34, y: 0.15, w: 0.50, h: 0.42 };           // chest close-up, so the mark reads at thumbnail size
  var seq = 0, cache = {};

  function load(src) {
    return new Promise(function (ok, bad) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = bad; i.src = src; });
  }
  function svgSized(txt) {                                      // SVGs without width/height draw at 0x0 or 300x150
    var vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(txt);
    var w = vb ? +vb[1] : 0, h = vb ? +vb[2] : 0;
    if (!(w > 0 && h > 0)) {
      var a = /<svg[^>]*\swidth\s*=\s*["']?([\d.]+)/i.exec(txt), b = /<svg[^>]*\sheight\s*=\s*["']?([\d.]+)/i.exec(txt);
      w = a ? +a[1] : 400; h = b ? +b[1] : 200;
    }
    var W = 900, H = Math.max(1, Math.round(W * h / w));
    txt = txt.replace(/<svg\b([^>]*)>/i, function (m, at) {
      at = at.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      if (!/viewBox/i.test(at)) at += ' viewBox="0 0 ' + w + ' ' + h + '"';
      return '<svg' + at + ' width="' + W + '" height="' + H + '">';
    });
    return URL.createObjectURL(new Blob([txt], { type: 'image/svg+xml' }));
  }
  function fetchLogo(domain) {
    if (cache[domain]) return cache[domain];
    cache[domain] = fetch(api() + encodeURIComponent(domain), { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw 0;
      var ct = r.headers.get('content-type') || '';
      if (/svg/.test(ct)) return r.text().then(function (t) { return load(svgSized(t)); });
      return r.blob().then(function (b) { return load(URL.createObjectURL(b)); });
    });
    cache[domain].catch(function () {});
    return cache[domain];
  }
  /* logo -> trimmed canvas with page-white removed; returns {c, light} or null */
  function prep(img) {
    var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) return null;
    var s = Math.min(1, 700 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * s)), h = Math.max(1, Math.round(h0 * s));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.drawImage(img, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h), p = d.data, n = w * h, i;
    var trans = 0; for (i = 0; i < n; i++) if (p[i * 4 + 3] < 200) trans++;
    if (trans / n < 0.03) {                                    // opaque raster: flood-fill the near-white border
      var seen = new Uint8Array(n), st = [], white = function (k) { var o = k * 4; return p[o] > 232 && p[o + 1] > 232 && p[o + 2] > 232; };
      for (i = 0; i < w; i++) { st.push(i, n - w + i); } for (i = 0; i < h; i++) { st.push(i * w, i * w + w - 1); }
      while (st.length) { var k = st.pop(); if (seen[k] || !white(k)) continue; seen[k] = 1; p[k * 4 + 3] = 0;
        var cx = k % w; if (cx > 0) st.push(k - 1); if (cx < w - 1) st.push(k + 1); if (k >= w) st.push(k - w); if (k < n - w) st.push(k + w); }
      var cleared = 0; for (i = 0; i < n; i++) if (seen[i]) cleared++;
      if (cleared / n < 0.04) return null;                     // a photo or a solid tile, not a mark on white
      x.putImageData(d, 0, 0);
    }
    var x0 = w, y0 = h, x1 = -1, y1 = -1, lum = 0, cnt = 0;
    for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
      var o = (yy * w + xx) * 4; if (p[o + 3] < 40) continue;
      if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy;
      lum += (0.2126 * p[o] + 0.7152 * p[o + 1] + 0.0722 * p[o + 2]) / 255; cnt++;
    }
    if (x1 < 0 || cnt < 60) return null;
    var t = document.createElement('canvas'); t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
    t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
    return { c: t, light: lum / cnt > 0.72 };
  }
  function compose(logo, garment) {
    var W = garment.naturalWidth, H = garment.naturalHeight;
    var cw = Math.round(W * CROP.w), ch = Math.round(H * CROP.h), sx = Math.round(W * CROP.x), sy = Math.round(H * CROP.y);
    var out = document.createElement('canvas'); out.width = cw; out.height = ch;
    var x = out.getContext('2d'); x.drawImage(garment, sx, sy, cw, ch, 0, 0, cw, ch);
    var lw = W * CHEST.wf / 100, lh = lw * logo.c.height / logo.c.width, maxH = W * 0.085;
    if (lh > maxH) { lh = maxH; lw = lh * logo.c.width / logo.c.height; }
    x.imageSmoothingQuality = 'high';
    x.drawImage(logo.c, W * CHEST.cx / 100 - lw / 2 - sx, H * CHEST.cy / 100 - lh / 2 - sy, lw, lh);
    return out;
  }
  function css() {
    if (document.getElementById('jdpLpCss')) return;
    var s = document.createElement('style'); s.id = 'jdpLpCss';
    s.textContent = '.jdp-lp{display:flex;align-items:center;gap:14px;padding:10px;border:1px solid #e3e6ea;border-radius:12px;background:#fff;animation:jdpLpIn .35s ease-out}' +
      '.jdp-lp canvas{width:150px;height:auto;border-radius:8px;flex:0 0 150px;background:#f3f4f6}' +
      '.jdp-lp b{display:block;font-size:15px;color:#0f7a3a;margin-bottom:3px}.jdp-lp span{font-size:13px;line-height:1.35;color:#4b5563}' +
      '@keyframes jdpLpIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}';
    document.head.appendChild(s);
  }
  window.JDP_FS_logoPreview = function (domain, el) {
    domain = String(domain || '').toLowerCase().replace(/^.*@/, '').replace(/^www\./, '').trim();
    if (!el || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return;
    var my = ++seq;
    fetchLogo(domain).then(function (img) {
      var logo = prep(img); if (!logo) throw 0;
      return load(IMG + (logo.light ? G.light : G.dark)).then(function (g) { return compose(logo, g); });
    }).then(function (cv) {
      if (my !== seq) return;                                  // the visitor has typed a different email since
      css(); el.innerHTML = '';
      var box = document.createElement('div'); box.className = 'jdp-lp';
      var t = document.createElement('div'); t.innerHTML = '<b>We found your logo ✓</b><span>Here it is on a hoodie. Your store will have it on 30+ items, each one priced.</span>';
      box.appendChild(cv); box.appendChild(t); el.appendChild(box); el.classList.add('show');
      try { if (window.fbq) fbq('trackCustom', 'LogoPreviewShown'); } catch (e) {}
    }).catch(function () { if (my === seq) { el.classList.remove('show'); el.innerHTML = ''; } });
  };
})();
