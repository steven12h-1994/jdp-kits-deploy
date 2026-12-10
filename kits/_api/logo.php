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

function data_dir(): string { return dirname(__DIR__, 3) . '/jdp-board-data/_logo'; }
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
function candidates(string $html, string $base, string $brand): array {
    $out = []; $len = max(1, strlen($html));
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
            if (strpos($hay, 'logo') !== false) $s += 60;
            elseif (preg_match('/logo|brand|navbar-brand|site-title|custom-logo/', $ctx)) $s += 40;
            else continue;
            if ($brand && strpos(preg_replace('/[^a-z0-9]/', '', $hay), $brand) !== false) $s += 25;
            if ($pos < $hdrEnd) $s += 30; elseif ($pos > $foot) $s -= 25;
            if (preg_match($neg, $hay)) $s -= 70;
            if (preg_match('/\.svg(\?|$)/i', $src)) $s += 12;
            if (preg_match('/white|reverse|negative|light|inverse|knockout|-wht|_wht|footer/i', $hay)) $s -= 30;
            if (strpos($hay, 'nologo') !== false) $s -= 80;   // reverse masters vanish on light garments
            if (preg_match('/favicon|icon-\d|\bicon\b|sprite|placeholder|blank|spacer|loading|1x1/i', $hay)) $s -= 30;
            $s -= (int)(20 * $pos / $len);
            $out[] = [$s, abs_url($src, $base)];
        }
    }
    $dec = html_entity_decode($html, ENT_QUOTES | ENT_HTML5);
    if (preg_match('/"logo"\s*:\s*(?:\{[^}]*?"url"\s*:\s*)?"([^"]+)"/i', $dec, $m)) $out[] = [70, abs_url(stripslashes($m[1]), $base)];
    /* logo files named anywhere in the page (JS/JSON-rendered headers: AEM, Next, Wix) */
    if (preg_match_all('#["\'(]((?:https?:)?[^"\'()\s<>]*logo[^"\'()\s<>/]*\.(?:svg|png|webp))(?:\?[^"\'()\s<>]*)?["\')]#i', $dec, $qq, PREG_OFFSET_CAPTURE)) {
        foreach ($qq[1] as [$u, $pos]) {
            $f = strtolower(basename($u)); $s = 22 - (int)(20 * $pos / max(1, strlen($dec)));
            if (preg_match($neg, $f)) $s -= 70;
            if (preg_match('/white|reverse|negative|inverse|knockout|footer|nologo/i', $f)) $s -= 30;
            if ($brand && strpos(preg_replace('/[^a-z0-9]/', '', $f), $brand) !== false) $s += 20;
            $out[] = [$s, abs_url(str_replace('\\/', '/', $u), $base)];
        }
    }
    /* inline <svg> logos (no file at all) */
    if (preg_match_all('#<svg\b[^>]*>.*?</svg>#is', $html, $sv, PREG_OFFSET_CAPTURE)) {
        foreach ($sv[0] as [$svg, $pos]) {
            if (strlen($svg) < 300 || strlen($svg) > 250000 || $pos > $hdrEnd + 20000) continue;
            $open = strtolower(substr($svg, 0, strpos($svg, '>') + 1)); $ctx = strtolower(substr($html, max(0, $pos - 400), 400));
            if (strpos($open, 'logo') === false && !preg_match('/logo|navbar-brand|site-title|custom-logo/', $ctx)) continue;
            if (preg_match('/icon|hamburger|menu|search|close|arrow|caret|social/', $open)) continue;
            $out[] = [45 - (int)(20 * $pos / $len), 'inline:' . base64_encode($svg)];
        }
    }
    if (preg_match_all('/<link\b[^>]*>/i', $html, $ll)) {
        foreach ($ll[0] as $tag) {
            $rel = strtolower(attr($tag, 'rel')); $href = attr($tag, 'href'); if (!$href) continue;
            if (strpos($rel, 'apple-touch-icon') !== false) $out[] = [8, abs_url($href, $base)];
            elseif (strpos($rel, 'icon') !== false && preg_match('/(\d{3,})x\1/', attr($tag, 'sizes') . $href, $z) && (int)$z[1] >= 180) $out[] = [4, abs_url($href, $base)];
        }
    }
    usort($out, fn($a, $b) => $b[0] <=> $a[0]);
    $seen = []; $res = [];
    foreach ($out as [$s, $u]) { if (!$u || isset($seen[$u])) continue; $seen[$u] = 1; $res[] = [$s, $u]; }
    return array_slice($res, 0, 6);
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
function find_logo(string $dom): ?array {
    $brand = preg_replace('/[^a-z0-9]/', '', explode('.', $dom)[0]);
    foreach (["https://$dom/", "https://www.$dom/", "http://www.$dom/"] as $home) {
        [$code, $html, $final] = fetch_url($home, HTML_MAX, 8);
        if ($code < 200 || $code >= 400 || strlen($html) < 200) continue;
        foreach (candidates($html, $final, strlen($brand) >= 3 ? $brand : '') as [$score, $u]) {
            if ($score < 0) break;
            if (strpos($u, 'inline:') === 0) {
                $img = base64_decode(substr($u, 7)); $c2 = 200; $u = $final . '#inline-svg';
                if (!preg_match('/<svg[^>]*xmlns=/i', $img)) $img = preg_replace('/<svg\b/i', '<svg xmlns="http://www.w3.org/2000/svg"', $img, 1);
            } else { [$c2, $img] = fetch_url($u, IMG_MAX, 6); }
            if ($c2 !== 200 || $img === '') continue;
            $type = sniff($img); if (!$type) continue;
            [$ok, $w, $h] = image_ok($img, $type);
            if ($ok && $type !== 'image/svg+xml' && $w >= 1000 && $w / max(1, $h) < 2.0 && !preg_match('/logo/i', basename(parse_url($u, PHP_URL_PATH) ?: '')) ) $ok = false;   // a photo, not a mark
            if ($ok) return ['bytes' => $img, 'type' => $type, 'src' => $u, 'w' => $w, 'h' => $h, 'score' => $score];
        }
        return null;     // the site answered; a second host is the same site
    }
    return null;
}

/* ---------------------------------------------------------------------------------------------- */
$d = strtolower(trim((string)($_GET['d'] ?? '')));
$d = preg_replace('#^https?://#', '', $d); $d = preg_replace('#[/?\#].*$#', '', $d);
if (strpos($d, '@') !== false) $d = substr($d, strrpos($d, '@') + 1);
$d = preg_replace('/^www\./', '', $d);
$json = isset($_GET['j']);
if (!preg_match('/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $d)) jout(400, ['ok' => false, 'err' => 'domain']);
if (in_array($d, FREEMAIL, true)) jout(404, ['ok' => false, 'err' => 'freemail']);

$dir = data_dir(); @mkdir($dir, 0775, true);
$key = $dir . '/' . sha1($d);
$meta = @json_decode((string)@file_get_contents($key . '.json'), true);
$cached = is_array($meta) && (time() - (int)$meta['t']) < ($meta['ok'] ? TTL_HIT : TTL_MISS) && (!$meta['ok'] || is_file($key . '.img'));
if (!$cached) {
    if (!rate_ok()) jout(429, ['ok' => false, 'err' => 'rate']);
    $r = find_logo($d);
    $meta = ['t' => time(), 'd' => $d, 'ok' => (bool)$r];
    if ($r) { @file_put_contents($key . '.img', $r['bytes'], LOCK_EX); $meta += ['type' => $r['type'], 'src' => $r['src'], 'w' => $r['w'], 'h' => $r['h'], 'score' => $r['score']]; }
    @file_put_contents($key . '.json', json_encode($meta, JSON_UNESCAPED_SLASHES), LOCK_EX);
}
if (!$meta['ok']) jout(404, ['ok' => false, 'err' => 'none']);
if ($json) jout(200, ['ok' => true, 'src' => $meta['src'], 'type' => $meta['type'], 'w' => $meta['w'], 'h' => $meta['h'], 'cached' => $cached]);
$bytes = $cached ? (string)@file_get_contents($key . '.img') : $r['bytes'];
header('Content-Type: ' . $meta['type']);
header('Cache-Control: public, max-age=86400');
header('X-Content-Type-Options: nosniff');
if ($meta['type'] === 'image/svg+xml') header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
echo $bytes;
