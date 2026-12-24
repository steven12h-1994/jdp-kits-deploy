<?php
/*
 * JDP live logo preview -- "We found your logo".
 * Built Dec 10 2026 for the free-store page (justdealspromotions.com/kits/free-store/): a visitor types a work
 * email, the page asks this endpoint for the logo on that email's company website and puts it on a hoodie
 * before they submit.
 *
 *   GET ?d=<domain>          -> the logo image itself (svg/png/jpg/webp/gif), same origin, so the page can draw it
 *                               on a canvas. 404 + JSON {ok:false} when nothing usable is found.
 *   GET ?d=<domain>&j=1      -> JSON {ok, src, type, w, h, cached}  (debug / QA)
 *
 * SINCE Dec 23 2026 (v2, "it used the wrong logo, this is bad!"): 
 *   - a company that ALREADY HAS A STORE never gets a guess: ?d= is matched against stores.php (domain -> store slug,
 *     maintained by the Studio) and the answer carries that store and its checked logo;
 *   - every pick carries conf: "high" (named logo in the page's own header, company name in the file, no rival) or "low".
 *     The website only applies a "high" pick by itself; a "low" one is always shown to the visitor to confirm;
 *   - &all=1 returns up to 5 candidates (then &i=0..4 serves each image) for the "Which one is yours?" step;
 *   - name: the company's real name as its own website writes it.
 *
 * HOW IT PICKS: reads the company homepage (https, then www.), scores every logo-ish candidate --
 * <img>/<source> whose src, alt, class or id says "logo" (header position and the company's own name win;
 * client / partner / award / footer marks lose), the schema.org "logo", apple-touch-icon / large icons --
 * then fetches the best candidates until one is a real image of a sane size. White-background knockout and
 * the garment composite happen in the browser (logo_preview.js).
 *
 * SAFETY (public endpoint):
 *  - hostname only (regex), must resolve to a PUBLIC address (no localhost / private / link-local / metadata),
 *    re-checked on every redirect hop; https/http on 80/443 only; 4 hops max
 *  - byte caps (HTML 1.5 MB, image 2 MB), short timeouts, image types whitelisted by magic bytes, SVG served with
 *    a script-blocking CSP and nosniff, freemail domains refused
 *  - per-IP budget (40 lookups/hour, cache hits free); results cached 14 days (misses 1 day) above the doc root
 */
/*
 * SINCE Dec 24 2026 (Steven: "you should be using justdealspromotions.com/kits/ to share"):
 *   GET ?d=<domain>&mk=1  -> JSON {ok, store:"/kits/<company>/", client, instant:1}. Gives a company its own store address right away.
 *                            Only when we are sure of the logo. Writes ONE small page, kits/<company>/index.html, that opens the full
 *                            catalogue in their logo (kits/home/instant.js). Never touches a folder that already exists. When the Studio
 *                            publishes the real store under the same slug it replaces this page; under another slug, stores.php wins and
 *                            the page forwards there. The logo is pinned, so a link that was shared never changes logo or loses it.
 *   GET ?inst=<slug>      -> that pinned logo.
 */
declare(strict_types=1);
@set_time_limit(25);

const LOOKUPS_PER_HR = 40;
const HTML_MAX = 1500000;
const IMG_MAX  = 2000000;
const TTL_HIT  = 14 * 86400;
const TTL_MISS = 86400;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const FREEMAIL = ['gmail.com','googlemail.com','hotmail.com','hotmail.ca','outlook.com','live.com','live.ca','msn.com',
  'yahoo.com','yahoo.ca','ymail.com','icloud.com','me.com','mac.com','aol.com','proton.me','protonmail.com','gmx.com',
  'shaw.ca','telus.net','rogers.com','sympatico.ca','bell.net','videotron.ca','cogeco.ca','eastlink.ca','sasktel.net',
  'mail.com','zoho.com','yandex.com','hey.com','fastmail.com'];

const VER = 4;                 // bump to ignore older cached picks
function data_dir(): string { return getenv('JDP_LD') ?: dirname(__DIR__, 3) . '/jdp-board-data/_logo'; }
/* stores.php: line 1 is a PHP exit guard, the rest is JSON {domain: slug}. Only a store that is really on disk counts. */
function store_for(string $d): ?array {
    $raw = (string)@file_get_contents(getenv('JDP_STORES') ?: __DIR__ . '/stores.php'); $p = strpos($raw, "\n");
    $map = $p === false ? null : json_decode(substr($raw, $p + 1), true);
    if (!is_array($map)) return null;
    $slug = $map[$d] ?? null;
    if (!is_string($slug) || !preg_match('/^[a-z0-9][a-z0-9-]{0,80}$/', $slug)) return null;
    $dir = dirname(__DIR__) . '/' . $slug;
    if (!is_file($dir . '/index.html')) return null;
    $img = is_file($dir . '/img/lg_full_brand.png') ? 'img/lg_full_brand.png' : '';
    $name = ''; $h = (string)@file_get_contents($dir . '/client.json', false, null, 0, 4000);
    if (preg_match('/"client"\s*:\s*("(?:[^"\\\\]|\\\\.)*")/', $h, $m)) $name = (string)json_decode($m[1]);
    return ['slug' => $slug, 'url' => '/kits/' . $slug . '/', 'client' => $name, 'img' => $img ? '/kits/' . $slug . '/' . $img . '?v=' . (int)@filemtime($dir . '/' . $img) : ''];
}
function jout(int $code, array $p): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($p, JSON_UNESCAPED_SLASHES); exit;
}
function rate_ok(): bool {
    $d = data_dir() . '/_rate';
    if (!is_dir($d) && !@mkdir($d, 0775, true)) return true;
    $f = $d . '/' . substr(sha1((string)($_SERVER['REMOTE_ADDR'] ?? '0')), 0, 24) . '.json';
    $now = time(); $fh = @fopen($f, 'c+'); if (!$fh) return true;
    flock($fh, LOCK_EX);
    $dec = json_decode((string)stream_get_contents($fh), true);
    $hits = is_array($dec) ? array_values(array_filter($dec, fn($t) => is_int($t) && $t > $now - 3600)) : [];
    $ok = count($hits) < LOOKUPS_PER_HR; if ($ok) $hits[] = $now;
    ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($hits)); flock($fh, LOCK_UN); fclose($fh);
    return $ok;
}
function public_host(string $h): bool {
    if (!preg_match('/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $h)) return false;
    if (getenv('JDP_LOGO_LOCALTEST') === '1') return true;     // sandbox DNS answers a private proxy IP; never set in production
    $ips = @gethostbynamel($h);
    if (!$ips) return false;
    foreach ($ips as $ip) {
        if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) return false;
    }
    return true;
}
/* GET with manual redirects so every hop is re-validated. Returns [code, body, finalUrl, contentType]. */
function fetch_url(string $url, int $max, int $timeout = 7): array {
    for ($hop = 0; $hop < 5; $hop++) {
        $p = parse_url($url);
        $sch = strtolower($p['scheme'] ?? ''); $host = strtolower($p['host'] ?? '');
        if (!in_array($sch, ['http', 'https'], true) || isset($p['port']) && !in_array((int)$p['port'], [80, 443], true)) return [0, '', $url, ''];
        if (!public_host($host)) return [0, '', $url, ''];
        $buf = ''; $over = false;
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => false, CURLOPT_FOLLOWLOCATION => false, CURLOPT_HEADER => false,
            CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 4, CURLOPT_USERAGENT => UA, CURLOPT_ENCODING => '',
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_HTTPHEADER => ['Accept: text/html,application/xhtml+xml,image/avif,image/webp,image/svg+xml,image/*;q=0.9,*/*;q=0.8', 'Accept-Language: en-CA,en;q=0.9'],
            CURLOPT_WRITEFUNCTION => function ($ch, $chunk) use (&$buf, &$over, $max) {
                $buf .= $chunk; if (strlen($buf) > $max) { $over = true; return 0; } return strlen($chunk); }]);
        curl_exec($c);
        $code = (int)curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        $loc = (string)curl_getinfo($c, CURLINFO_REDIRECT_URL);
        $ct = strtolower((string)curl_getinfo($c, CURLINFO_CONTENT_TYPE));
        curl_close($c);
        if ($code >= 300 && $code < 400 && $loc) { $url = $loc; continue; }
        if ($over && $max === IMG_MAX) return [0, '', $url, ''];
        return [$code, $buf, $url, $ct];
    }
    return [0, '', $url, ''];
}
function abs_url(string $u, string $base): string {
    $u = trim(html_entity_decode($u, ENT_QUOTES | ENT_HTML5));
    if ($u === '' || stripos($u, 'data:') === 0 || stripos($u, 'javascript:') === 0) return '';
    if (preg_match('#^https?://#i', $u)) return $u;
    $b = parse_url($base); $root = $b['scheme'] . '://' . $b['host'];
    if (strpos($u, '//') === 0) return $b['scheme'] . ':' . $u;
    if ($u[0] === '/') return $root . $u;
    $dir = preg_replace('#/[^/]*$#', '/', $b['path'] ?? '/');
    return $root . $dir . $u;
}
function attr(string $tag, string $name): string {
    return preg_match('/\s' . $name . '\s*=\s*("([^"]*)"|\'([^\']*)\'|([^\s>]+))/i', $tag, $m) ? ($m[2] ?? '') . ($m[3] ?? '') . ($m[4] ?? '') : '';
}
function sniff(string $b): string {
    if (strncmp($b, "\x89PNG", 4) === 0) return 'image/png';
    if (strncmp($b, "\xFF\xD8\xFF", 3) === 0) return 'image/jpeg';
    if (strncmp($b, 'GIF8', 4) === 0) return 'image/gif';
    if (strncmp($b, 'RIFF', 4) === 0 && substr($b, 8, 4) === 'WEBP') return 'image/webp';
    $head = ltrim(substr($b, 0, 600));
    if (preg_match('/^(<\?xml[^>]*>\s*)?(<!--.*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/is', $head)) return 'image/svg+xml';
    return '';
}
/* Score candidates. Higher is better. */
function stem(string $u): string { return preg_replace('/([-_]?\d+x\d+|@2x|-scaled|\?.*$)/i', '', strtolower(basename((string)parse_url($u, PHP_URL_PATH)))); }
const JUNK = '#godaddy|squarespace|wordpress|elementor|shopify|cookie(yes|bot|law)|onetrust|iubenda|recaptcha|powered[-_ ]?by|anniversar|\d+(th|years?)[-_ ]|years[-_ ]|great[-_ ]?place|best[-_ ]?managed|iso[-_ ]?\d|isnetworld|avetta|cqn|comply[-_ ]?works|ihsa|goldseal|\bcor\b#i';
/* a site builder's own logo, an award, a certificate. Names are read from the FILE NAME and alt text only: real logos live on squarespace-cdn.com and in /uploads/elementor/ too */
function junk(string $u, string $alt = ''): bool {
    if (strpos($u, 'inline:') === 0) return false;
    return (bool)preg_match('#logo-default|default-logo|wsimg\.com/isteam/ip/static|/pwa-app/|gstatic\.com#i', $u) || (bool)preg_match(JUNK, basename((string)parse_url($u, PHP_URL_PATH)) . ' ' . $alt);
}
/* does this file/alt carry the company's name? (never the host: every file on greenpark.ca "contains" greenpark) */
function has_brand(string $t, string $brand): bool {
    if ($brand === '') return false;
    $t = (string)preg_replace('#https?://[^/\s]+|//[^/\s]+#', '', strtolower(rawurldecode($t)));
    $t = str_replace('and', '', (string)preg_replace('/[^a-z0-9]/', '', $t)); $b = str_replace('and', '', $brand);
    $short = (string)preg_replace('/(group|construction|constructors|electrical|electric|mechanical|roofing|companies|company|contracting|contractors|builders|homes|canada|canadian|industries|services|logistics|transport|equipment|rentals|engineering|solutions|technica|corp|inc|ltd|co)+$/', '', $b);
    return ($b !== '' && strpos($t, $b) !== false) || (strlen($short) >= 4 && strpos($t, $short) !== false);
}
function candidates(string $html, string $base, string $brand): array {
    $out = []; $len = max(1, strlen($html));
    $realHdr = stripos($html, '</header>') !== false;
    $foot = stripos($html, '<footer'); if ($foot === false) $foot = (int)($len * 0.82);
    $hdrEnd = stripos($html, '</header>'); if ($hdrEnd === false) $hdrEnd = (int)min($len * 0.25, 60000);
    $neg = '/client|partner|sponsor|award|member|certif|badge|accredit|association|chamber|bbb|cor[-_]?logo|google|facebook|linkedin|instagram|twitter|youtube|tiktok|houzz|trustpilot|payment|visa|mastercard|app[-_]?store|play[-_]?store|flag|avatar|team|staff|testimonial|review|banner|slider|hero|gallery|blog/i';
    if (preg_match_all('/<(img|source)\b[^>]*>/i', $html, $mm, PREG_OFFSET_CAPTURE)) {
        foreach ($mm[0] as [$tag, $pos]) {
            $srcs = [attr($tag, 'src'), attr($tag, 'data-src'), attr($tag, 'data-lazy-src')];
            $set = attr($tag, 'srcset') ?: attr($tag, 'data-srcset');
            if ($set) { $parts = array_map('trim', explode(',', $set)); $last = end($parts); $srcs[] = preg_split('/\s+/', $last)[0]; }
            $src = ''; foreach ($srcs as $s) if ($s && stripos($s, 'data:') !== 0) { $src = $s; }
            if (!$src) continue;
            $hay = strtolower($src . ' ' . attr($tag, 'alt') . ' ' . attr($tag, 'class') . ' ' . attr($tag, 'id') . ' ' . attr($tag, 'title'));
            $ctx = strtolower(substr($html, max(0, $pos - 400), 400));          // parent markup (e.g. class="site-logo")
            $s = 0;
            $named = strpos($hay, 'logo') !== false; $home = (bool)preg_match('#<a\b[^>]*href\s*=\s*["\'](/|\./|index\.\w+|https?://[^/"\']+/?)(en/?|en-ca/?|fr/?)?["\'][^>]*>(?:(?!</a>).)*$#is', substr($html, max(0, $pos - 900), min($pos, 900)));
            $bh = has_brand($src . ' ' . attr($tag, 'alt') . ' ' . attr($tag, 'title'), $brand);
            if (strpos($hay, 'logo') !== false) $s += 60;
            elseif (preg_match('/logo|brand|navbar-brand|site-title|custom-logo/', $ctx)) $s += 40;
            elseif ($home && $pos < $hdrEnd) $s += 40;
            else continue;
            $bad = junk($src, attr($tag, 'alt')); if ($bad) continue;
            if ($home) $s += 15;
            if ($bh) $s += 25;
            if ($pos < $hdrEnd) $s += 30; elseif ($pos > $foot) $s -= 25;
            if (preg_match($neg, $hay)) $s -= 70;
            if (preg_match('/\.svg(\?|$)/i', $src)) $s += 12;
            if (preg_match('/white|reverse|negative|light|inverse|knockout|-wht|_wht|footer/i', $hay)) $s -= 30;
            if (strpos($hay, 'nologo') !== false) $s -= 80;   // reverse masters vanish on light garments
            if (preg_match('/favicon|icon-\d|\bicon\b|sprite|placeholder|blank|spacer|loading|1x1/i', $hay)) $s -= 30;
            $s -= (int)(20 * $pos / $len);
            $negd = (bool)preg_match($neg, $hay);
            $bf = $named && has_brand(basename((string)parse_url($src, PHP_URL_PATH)), $brand) && preg_match('/logo/i', $src);
            $hi = !$bad && !$negd && (($pos < $hdrEnd && ($bh || ($home && ($named || $realHdr)))) || ($bf && $pos < $foot));
            $out[] = [$s, abs_url($src, $base), $hi ? 2 : ($bh && $named && !$bad && !$negd ? 1 : 0)];
        }
    }
    $dec = html_entity_decode($html, ENT_QUOTES | ENT_HTML5);
    if (preg_match('/"logo"\s*:\s*(?:\{[^}]*?"url"\s*:\s*)?"([^"]+)"/i', $dec, $m)) { $u = stripslashes($m[1]); $b = has_brand(basename($u), $brand);
        $out[] = [70, abs_url($u, $base), $b && preg_match('/logo/i', $u) ? 1 : 0]; }
    /* logo files named anywhere in the page (JS/JSON-rendered headers: AEM, Next, Wix) */
    if (preg_match_all('#["\'(]((?:https?:)?[^"\'()\s<>]*logo[^"\'()\s<>/]*\.(?:svg|png|webp))(?:\?[^"\'()\s<>]*)?["\')]#i', $dec, $qq, PREG_OFFSET_CAPTURE)) {
        foreach ($qq[1] as [$u, $pos]) {
            $f = strtolower(basename($u)); $s = 22 - (int)(20 * $pos / max(1, strlen($dec)));
            if (preg_match($neg, $f)) $s -= 70;
            if (preg_match('/white|reverse|negative|inverse|knockout|footer|nologo/i', $f)) $s -= 30;
            if (has_brand($f, $brand)) $s += 20;
            
            $out[] = [$s, abs_url(str_replace('\\/', '/', $u), $base), 0];
        }
    }
    /* inline <svg> logos (no file at all) */
    if (preg_match_all('#<svg\b[^>]*>.*?</svg>#is', $html, $sv, PREG_OFFSET_CAPTURE)) {
        foreach ($sv[0] as [$svg, $pos]) {
            if (strlen($svg) < 300 || strlen($svg) > 250000 || $pos > $hdrEnd + 20000) continue;
            $open = strtolower(substr($svg, 0, strpos($svg, '>') + 1)); $ctx = strtolower(substr($html, max(0, $pos - 400), 400));
            if (strpos($open, 'logo') === false && !preg_match('/logo|navbar-brand|site-title|custom-logo/', $ctx)) continue;
            if (preg_match('/icon|hamburger|menu|search|close|arrow|caret|social/', $open)) continue;
            $home = (bool)preg_match('#<a\b[^>]*href\s*=\s*["\'](/|https?://[^/"\']+/?)["\'][^>]*>(?:(?!</a>).)*$#is', substr($html, max(0, $pos - 700), min($pos, 700)));
            $out[] = [($home ? 70 : 45) - (int)(20 * $pos / $len), 'inline:' . base64_encode($svg), $home && $pos < $hdrEnd ? 2 : 0];
        }
    }
    if (preg_match_all('/<link\b[^>]*>/i', $html, $ll)) {
        foreach ($ll[0] as $tag) {
            $rel = strtolower(attr($tag, 'rel')); $href = attr($tag, 'href'); if (!$href) continue;
            if (strpos($rel, 'apple-touch-icon') !== false) $out[] = [8, abs_url($href, $base), 0];
            elseif (strpos($rel, 'icon') !== false && preg_match('/(\d{3,})x\1/', attr($tag, 'sizes') . $href, $z) && (int)$z[1] >= 180) $out[] = [4, abs_url($href, $base), 0];
        }
    }
    usort($out, fn($a, $b) => $b[0] <=> $a[0]);
    /* one file, several sizes = one logo. A header with two different "sure" marks (a parent brand, an award) is not sure at all */
    $seen = []; $res = []; $sure = [];
    foreach ($out as [$s, $u, $c]) { if (!$u || junk($u)) continue; $k = strpos($u, 'inline:') === 0 ? md5($u) : (preg_match('#/images\?|_next/image|/is/content/#', $u) ? $u : stem($u));
        if (isset($seen[$k])) { if ($c > $res[$seen[$k]][2]) $res[$seen[$k]][2] = $c; continue; }
        $seen[$k] = count($res); $res[] = [$s, $u, $c]; }
    foreach ($res as $x) if ($x[2] === 2 && $x[0] >= $res[0][0] - 12) $sure[] = $x[1];
    $rival = count(array_unique(array_map(fn($u) => preg_replace('/(white|wht|black|blk|dark|light|colou?r|rev(erse)?|mobile|desktop|sticky|small|large|footer|[-_.\d])/', '', stem($u)), $sure))) > 1;
    if ($rival) foreach ($res as &$x) if ($x[2] === 2 && !has_brand($x[1], $brand)) $x[2] = 0;
    unset($x);
    return array_slice($res, 0, 9);
}
function image_ok(string $b, string $type): array {
    if ($type === 'image/svg+xml') {
        if (strlen($b) < 120 || preg_match('/<image\b[^>]*href\s*=\s*["\'](?!data:)/i', $b)) return [false, 0, 0];  // external refs won't render as <img>
        return [true, 0, 0];
    }
    $sz = @getimagesizefromstring($b); if (!$sz) return [false, 0, 0];
    [$w, $h] = $sz;
    if ($w < 60 || $h < 16 || $w * $h < 3000) return [false, $w, $h];       // favicons and spacers
    if ($w / max(1, $h) > 12 || $h / max(1, $w) > 4) return [false, $w, $h];
    return [true, $w, $h];
}
/* the company's name the way its own site writes it: only accepted when it matches the domain */
function site_name(string $html, string $brand): string {
    $c = [];
    if (preg_match('/<meta\b[^>]*property\s*=\s*["\']og:site_name["\'][^>]*>/i', $html, $m)) $c[] = attr($m[0], 'content');
    if (preg_match_all('/"@type"\s*:\s*"(?:Organization|LocalBusiness|Corporation|GeneralContractor)"[^{}]*?"name"\s*:\s*"([^"]{2,80})"/i', $html, $mm)) $c = array_merge($c, array_map(fn($x) => (string)(json_decode('"' . $x . '"') ?? $x), $mm[1]));
    if (preg_match('/<title[^>]*>(.*?)<\/title>/is', $html, $m)) $c = array_merge($c, preg_split('/\s+[|\-\x{2013}\x{2014}:\x{00b7}\x{2022}»]\s+|\s*[|:]\s*/u', html_entity_decode(trim($m[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?: []);
    $c2 = []; foreach ($c as $n) foreach (preg_split('/\s+[\-\x{2013}\x{2014}|:]\s+/u', html_entity_decode($n, ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?: [$n] as $z) $c2[] = $z;
    foreach ($c2 as $n) {
        $n = trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($n), ENT_QUOTES | ENT_HTML5, 'UTF-8')) ?? '');
        $n = trim(preg_replace('/^(home|welcome to|homepage)\s+/i', '', preg_replace('/[,.]?\s+(inc|ltd|limited|corp|llc|lt[ée]e|us|usa)\.?$/iu', '', $n) ?? '') ?? '');
        if (mb_strlen($n) < 2 || mb_strlen($n) > 42 || preg_match('/\.(com|ca|net|org)$/i', $n)) continue;
        $k = preg_replace('/[^a-z0-9]/', '', strtolower($n)); $k2 = preg_replace('/(and)/', '', $k); $b2 = preg_replace('/(and)/', '', $brand);
        if (strlen($k) < 2) continue;
        $ini = ''; foreach (preg_split('/[\s&-]+/', $n) as $w) $ini .= strtolower(substr($w, 0, 1));
        if ($k === $brand || strpos($k2, $b2) === 0 || (strlen($k) >= 4 && strpos($b2, $k2) === 0) || (strlen($brand) >= 3 && $ini === $brand)) return $n;
    }
    return '';
}
/* returns [images, name]; $want = how many candidates to bring back (1 = just the best) */
function find_logo(string $dom, int $want): array {
    $t0 = microtime(true); $brand = preg_replace('/[^a-z0-9]/', '', explode('.', $dom)[0]); $got = []; $name = ''; $hash = [];
    foreach (["https://$dom/", "https://www.$dom/", "http://www.$dom/"] as $home) {
        if (microtime(true) - $t0 > 9) break;
        [$code, $html, $final] = fetch_url($home, HTML_MAX, 7);
        if ($code < 200 || $code >= 400 || $code === 202 || strlen($html) < 600) continue;
        $name = site_name($html, $brand);
        /* the address forwards to another company's site (a parent, a merger, a parked page): never sure */
        $host = preg_replace('/[^a-z0-9]/', '', (string)preg_replace('/^www\./', '', strtolower((string)parse_url($final, PHP_URL_HOST))));
        $moved = strlen($brand) >= 3 && strpos($host, substr($brand, 0, 6)) === false;
        foreach (candidates($html, $final, strlen($brand) >= 3 ? $brand : '') as [$score, $u, $c]) {
            if ($score < ($want > 1 ? -25 : 0) || count($got) >= $want || microtime(true) - $t0 > ($want > 1 ? 16 : 11)) break;
            if (strpos($u, 'inline:') === 0) {
                $img = base64_decode(substr($u, 7)); $c2 = 200; $u = $final . '#inline-svg';
                if (!preg_match('/<svg[^>]*xmlns=/i', $img)) $img = preg_replace('/<svg\b/i', '<svg xmlns="http://www.w3.org/2000/svg"', $img, 1);
                if (preg_match('/<use\b/i', $img) && !preg_match('/<(path|g|text)\b/i', $img)) continue;      // points at a sprite we don't have
            } else { [$c2, $img] = fetch_url($u, IMG_MAX, 6); }
            if ($c2 !== 200 || $img === '') continue;
            $type = sniff($img); if (!$type) continue;
            [$ok, $w, $h] = image_ok($img, $type);
            if ($ok && $type !== 'image/svg+xml' && $w >= 1000 && $w / max(1, $h) < 2.0 && !preg_match('/logo/i', basename(parse_url($u, PHP_URL_PATH) ?: ''))) $ok = false;   // a photo, not a mark
            if (!$ok || isset($hash[md5($img)])) continue; $hash[md5($img)] = 1;
            $got[] = ['bytes' => $img, 'type' => $type, 'src' => $u, 'w' => $w, 'h' => $h, 'score' => $score, 'conf' => $c === 2 && !$moved ? 'high' : 'low'];
        }
        break;     // the site answered; a second host is the same site
    }
    /* blocked or logo-less site: its browser-tab icon is better than nothing, but only ever as a choice */
    if (count($got) < $want && ($want > 1 || !$got) && microtime(true) - $t0 < 14) {
        [$c2, $img] = fetch_url('https://www.google.com/s2/favicons?sz=256&domain=' . rawurlencode($dom), IMG_MAX, 5);
        $type = $c2 === 200 ? sniff($img) : '';
        if ($type) { $sz = @getimagesizefromstring($img); if ($sz && $sz[0] >= 96 && !isset($hash[md5($img)])) $got[] = ['bytes' => $img, 'type' => $type, 'src' => 'icon', 'w' => $sz[0], 'h' => $sz[1], 'score' => 0, 'conf' => 'low']; }
    }
    return [$got, $name];
}

/* ---- the company's own address, before its store is built ---- */
function slugify(string $n): string {
    $n = str_replace(['&', '+'], ' and ', html_entity_decode($n, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    $a = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $n); if (is_string($a) && $a !== '') $n = $a;
    $n = str_replace(["'", '`', '"', '^', '~'], '', $n);
    return trim(substr(trim((string)preg_replace('/[^a-z0-9]+/', '-', strtolower($n)), '-'), 0, 48), '-');
}
function inst_dir(): string { return data_dir() . '/_inst'; }
function inst_page(string $slug, string $name, string $d): string {
    $n = htmlspecialchars($name, ENT_QUOTES | ENT_HTML5, 'UTF-8'); $u = 'https://justdealspromotions.com/kits/' . $slug . '/';
    $j = json_encode(['client' => $name, 'd' => $d, 'slug' => $slug], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    $t = $n . " \u{2014} Branded Apparel \u{00b7} Just Deals Promotions"; $ds = 'Branded apparel for ' . $n . ', with your logo and pricing.'; $im = 'https://justdealspromotions.com/kits/home/share.jpg';
    return '<!doctype html><html lang=en><head><script>if(location.hostname==="www.justdealspromotions.com")location.replace("https://justdealspromotions.com"+location.pathname+location.search+location.hash);document.documentElement.classList.add("js")</script>'
        . '<meta charset=utf-8><meta http-equiv="Cache-Control" content="no-cache, must-revalidate"><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex>'
        . "<title>$t</title><meta name=description content=\"$ds\"><link rel=icon type=\"image/png\" href=\"/kits/demo/img/favicon.png\">"
        . "<meta property=\"og:type\" content=website><meta property=\"og:title\" content=\"$t\"><meta property=\"og:description\" content=\"$ds\"><meta property=\"og:url\" content=\"$u\">" . "<meta property=\"og:image\" content=\"$im\"><meta name=\"twitter:card\" content=\"summary_large_image\">"
        . '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel=stylesheet>'
        . '<script>document.write(\'<link rel="stylesheet" href="/kits/_app/store.css?h\'+Math.floor(Date.now()/120000)+\'">\');</script><style>:root{--a:#1b2027}</style></head>'
        . '<body><div id=app><div class=spin></div></div><script id=jdpinst type="application/json">' . $j . '</script>'
        . '<script>document.write(\'<scr\'+\'ipt charset="utf-8" src="/kits/home/instant.js?h\'+Math.floor(Date.now()/120000)+\'"><\/scr\'+\'ipt>\');</script></body></html>';
}
/* $m = the cached lookup for $d (first pick is "high"), $key = its cache files */
function instant_store(string $d, array $m, string $key): ?array {
    $dir = inst_dir(); if (!is_dir($dir) && !@mkdir($dir, 0775, true)) return null;
    $kits = getenv('JDP_KITS') ?: dirname(__DIR__); $reg = $dir . '/' . sha1($d) . '.json';
    $lk = @fopen($dir . '/_lock', 'c'); if (!$lk) return null; flock($lk, LOCK_EX);
    try {
        $r = json_decode((string)@file_get_contents($reg), true);
        if (is_array($r) && is_file($kits . '/' . $r['slug'] . '/index.html')) return $r;
        $day = $dir . '/_day_' . gmdate('Ymd'); $n = (int)@file_get_contents($day); if ($n >= 150) return null;      // a runaway script, not customers
        $base = explode('.', $d)[0]; $name = trim((string)($m['name'] ?? ''));
        if ($name === '') { $name = ucwords(str_replace(['-', '_'], ' ', $base)); if (strlen($name) <= 4) $name = strtoupper($name); }
        $slug = '';
        foreach ([slugify($name), slugify($base), slugify(str_replace('.', '-', $d))] as $s) {
            if (strlen($s) < 2 || preg_match('/^(home|demo|kits?|free-store|privacy-policy|just-deals.*|admin|login|api|app|test|zz-.*)$/', $s)) continue;
            if (!file_exists($kits . '/' . $s)) { $slug = $s; break; }
        }
        if ($slug === '' || !@mkdir($kits . '/' . $slug, 0755)) return null;
        $r = ['slug' => $slug, 'client' => $name, 'd' => $d, 'type' => $m['c'][0]['type'], 't' => time()];
        $tmp = $kits . '/' . $slug . '/.i-' . bin2hex(random_bytes(4));
        if (!@copy("$key.0.img", "$dir/$slug.img") || @file_put_contents($tmp, inst_page($slug, $name, $d)) === false || !@rename($tmp, $kits . '/' . $slug . '/index.html')) { @unlink($tmp); @rmdir($kits . '/' . $slug); return null; }
        @chmod($kits . '/' . $slug . '/index.html', 0644);
        @file_put_contents("$dir/$slug.type", $r['type']); @file_put_contents($reg, json_encode($r, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE)); @file_put_contents($day, (string)($n + 1));
        return $r;
    } finally { flock($lk, LOCK_UN); fclose($lk); }
}
function send_img(string $type, string $file, int $age): void {
    header('Content-Type: ' . $type); header('Cache-Control: ' . ($age > 600 ? 'public' : 'private') . ', max-age=' . $age); header('X-Content-Type-Options: nosniff');
    if ($type === 'image/svg+xml') header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
    readfile($file); exit;
}
if (isset($_GET['inst'])) {
    $s = (string)$_GET['inst']; $f = inst_dir() . '/' . $s;
    if (!preg_match('/^[a-z0-9][a-z0-9-]{0,60}$/', $s) || !is_file("$f.img")) jout(404, ['ok' => false, 'err' => 'none']);
    send_img((string)@file_get_contents("$f.type") ?: 'image/png', "$f.img", 86400);
}
/* ---------------------------------------------------------------------------------------------- */
$d = strtolower(trim((string)($_GET['d'] ?? '')));
$d = preg_replace('#^https?://#', '', $d); $d = preg_replace('#[/?\#].*$#', '', $d);
if (strpos($d, '@') !== false) $d = substr($d, strrpos($d, '@') + 1);
$d = preg_replace('/^www\./', '', $d);
$json = isset($_GET['j']);
if (!preg_match('/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $d)) jout(400, ['ok' => false, 'err' => 'domain']);
if (in_array($d, FREEMAIL, true)) jout(404, ['ok' => false, 'err' => 'freemail']);

$i = max(0, min(4, (int)($_GET['i'] ?? 0))); $all = !empty($_GET['all']);
$st = store_for($d);
if ($st && !$all && !isset($_GET['i'])) {
    if ($json || !empty($_GET['mk'])) jout(200, ['ok' => true, 'store' => $st['url'], 'client' => $st['client'], 'name' => $st['client'], 'logo' => $st['img'], 'conf' => 'high']);
    if ($st['img']) { header('Location: ' . $st['img'], true, 302); exit; }
}

$dir = data_dir(); @mkdir($dir, 0775, true);
$key = $dir . '/' . sha1($d);
$meta = @json_decode((string)@file_get_contents($key . '.json'), true);
$fresh = is_array($meta) && ($meta['ver'] ?? 1) === VER && (time() - (int)$meta['t']) < (!empty($meta['c']) ? TTL_HIT : TTL_MISS);
if ($fresh) foreach ($meta['c'] as $n => $_) if (!is_file("$key.$n.img")) $fresh = false;
$cached = $fresh && (!$all || !empty($meta['all']));
if (!$cached) {
    if (!rate_ok()) jout(429, ['ok' => false, 'err' => 'rate']);
    [$got, $name] = find_logo($d, $all ? 5 : 1);
    $meta = ['ver' => VER, 't' => time(), 'd' => $d, 'name' => $name, 'all' => $all ? 1 : 0, 'c' => []];
    foreach ($got as $n => $g) { @file_put_contents("$key.$n.img", $g['bytes'], LOCK_EX); unset($g['bytes']); $meta['c'][] = $g; }
    @file_put_contents($key . '.json', json_encode($meta, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE), LOCK_EX);
}
$c = $meta['c'];
if (!empty($_GET['mk'])) {
    if (!$c || ($c[0]['conf'] ?? '') !== 'high') jout(200, ['ok' => false, 'err' => 'logo', 'name' => $meta['name']]);
    $r = instant_store($d, $meta, $key);
    if (!$r) jout(200, ['ok' => false, 'err' => 'write', 'name' => $meta['name']]);
    jout(200, ['ok' => true, 'store' => '/kits/' . $r['slug'] . '/', 'client' => $r['client'], 'name' => $r['client'], 'conf' => 'high', 'instant' => 1]);
}
if ($json) {
    $o = ['ok' => (bool)$c, 'name' => $meta['name'], 'n' => count($c), 'conf' => $c[0]['conf'] ?? '', 'cached' => $cached];
    if ($c) $o += ['src' => $c[0]['src'], 'type' => $c[0]['type'], 'w' => $c[0]['w'], 'h' => $c[0]['h']];
    jout(200, $o);
}
if (!isset($c[$i])) jout(404, ['ok' => false, 'err' => 'none']);
header('Content-Type: ' . $c[$i]['type']);
header('Cache-Control: private, max-age=600');      // the choice of image behind ?d= can improve; never pin a wrong one in a browser
header('X-Content-Type-Options: nosniff');
if ($c[$i]['type'] === 'image/svg+xml') header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
readfile("$key.$i.img");
