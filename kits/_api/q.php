<?php
/*
 * JDP quote links -- the address a customer forwards to their boss or team.
 *
 * WHY THIS EXISTS (Steven, 2026-11-29: "make our quote page so attractive, informative, and easy to
 * share that our customers effectively become our internal salespeople")
 * A quote gets passed around inside the buyer's company: pasted into Teams or Slack, sent by text,
 * forwarded by email. Kit pages are static HTML, so every quote link previewed as the store's
 * generic title and a WHITE logo on a white card, which looks like nothing. This page gives each
 * quote its own preview (their logo on the products, the total, the piece count) and sends people
 * straight on to the live quote.
 *
 *   GET  ?k=<kit>&b=<board>            people: 302 to /kits/<kit>/?b=<board>&quote=1
 *                                      link-preview bots: a tiny page with this quote's og:tags
 *   GET  ?k=<kit>&b=<board>&img=1      the preview picture (JPEG), or the kit logo if none yet
 *   POST {kit, b, sum:{t,n,s,pp}, img:"data:image/jpeg;base64,..."}   the store saves both when a
 *                                      quote link is created
 *
 * STORAGE: <account>/jdp-board-data/<kit>/_cards/<board>.json|.jpg -- beside boards.php's data,
 * above the document root and outside the mirror. A card is only accepted for a board that exists.
 */
declare(strict_types=1);

const MAX_POST = 900000;   // a 1200x630 JPEG at q.86 is ~80-200 KB; base64 adds a third

function slug(?string $s, int $max = 100): string {
    $s = strtolower(trim((string)$s));
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    return substr(trim($s, '-'), 0, $max);
}
function data_root(): string { return dirname(__DIR__, 3) . '/jdp-board-data'; }
function kits_dir(): string { return dirname(__DIR__); }
function card_dir(string $kit): string { return data_root() . '/' . $kit . '/_cards'; }
function board_exists(string $kit, string $b): bool { return is_file(data_root() . '/' . $kit . '/' . $b . '.json'); }
function json_out(int $code, array $p): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($p, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
function cut(string $s, int $n): string { return function_exists('mb_substr') ? mb_substr($s, 0, $n) : substr($s, 0, $n); }
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES | ENT_HTML5, 'UTF-8'); }

/* Per-IP write budget, same idea as boards.php: stops one script filling the disk. */
function rate_ok(string $kit): bool {
    $dir = data_root() . '/_rate';
    if (!is_dir($dir) && !@mkdir($dir, 0775, true)) return true;
    $f = $dir . '/c' . substr(sha1((string)($_SERVER['REMOTE_ADDR'] ?? '0') . '|' . $kit), 0, 23) . '.json';
    $now = time(); $hits = [];
    if (is_file($f)) { $d = json_decode((string)@file_get_contents($f), true); if (is_array($d)) $hits = $d; }
    $hits = array_values(array_filter($hits, static fn($t) => is_int($t) && $t > $now - 3600));
    if (count($hits) >= 120) return false;
    $hits[] = $now; @file_put_contents($f, json_encode($hits), LOCK_EX);
    return true;
}

/* The store's own config, for the client name and logo. Read from the kit's index.html. */
function kit_cfg(string $kit): array {
    $html = @file_get_contents(kits_dir() . '/' . $kit . '/index.html', false, null, 0, 400000);
    $out = ['client' => '', 'logo' => ''];
    if (!$html) return $out;
    if (preg_match('/"client"\s*:\s*"((?:[^"\\\\]|\\\\.)*)"/', $html, $m)) $out['client'] = (string)json_decode('"' . $m[1] . '"');
    foreach (['lg_full_brand.png', 'lg_full_dark.png', 'logo-white.png'] as $f) {
        if (is_file(kits_dir() . '/' . $kit . '/img/' . $f)) { $out['logo'] = 'img/' . $f; break; }
    }
    return $out;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

/* ------------------------------ SAVE A CARD ------------------------------ */
if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > MAX_POST) json_out(413, ['ok' => false, 'error' => 'too large']);
    $in = json_decode($raw, true);
    if (!is_array($in)) json_out(400, ['ok' => false, 'error' => 'bad json']);
    $kit = slug($in['kit'] ?? ''); $b = slug($in['b'] ?? '');
    if ($kit === '' || $b === '' || !is_dir(kits_dir() . '/' . $kit)) json_out(400, ['ok' => false, 'error' => 'kit and b required']);
    if (!board_exists($kit, $b)) json_out(404, ['ok' => false, 'error' => 'no such quote']);
    if (!rate_ok($kit)) json_out(429, ['ok' => false, 'error' => 'too many, try shortly']);
    $dir = card_dir($kit);
    if (!is_dir($dir) && !@mkdir($dir, 0775, true)) json_out(500, ['ok' => false, 'error' => 'storage unavailable']);
    $s = is_array($in['sum'] ?? null) ? $in['sum'] : [];
    $clean = static fn($v, int $n) => cut(preg_replace('/[^\p{L}\p{N} $€£.,·\-\/]/u', '', (string)$v) ?? '', $n);
    $sum = ['t' => $clean($s['t'] ?? '', 24), 'n' => (int)($s['n'] ?? 0), 's' => (int)($s['s'] ?? 0),
            'pp' => $clean($s['pp'] ?? '', 24), 'cur' => $clean($s['cur'] ?? '', 4),
            'lg' => in_array($s['lg'] ?? '', ['all', 'some', 'none'], true) ? $s['lg'] : 'all', 'at' => time()];
    if ($sum['t'] !== '' || $sum['n'] > 0) @file_put_contents($dir . '/' . $b . '.json', json_encode($sum, JSON_UNESCAPED_UNICODE), LOCK_EX);
    $img = (string)($in['img'] ?? '');
    $saved = false;
    if (strpos($img, 'data:image/jpeg;base64,') === 0) {
        $bin = base64_decode(substr($img, 23), true);
        $info = $bin ? @getimagesizefromstring($bin) : false;
        if ($info && $info[2] === IMAGETYPE_JPEG && $info[0] <= 2400 && $info[1] <= 1400) {
            $saved = @file_put_contents($dir . '/' . $b . '.jpg', $bin, LOCK_EX) !== false;
        }
    }
    json_out(200, ['ok' => true, 'img' => $saved]);
}

if ($method !== 'GET' && $method !== 'HEAD') json_out(405, ['ok' => false, 'error' => 'method not allowed']);

$kit = slug($_GET['k'] ?? ''); $b = slug($_GET['b'] ?? '');
if ($kit === '' || !is_file(kits_dir() . '/' . $kit . '/index.html')) { header('Location: https://justdealspromotions.com/', true, 302); exit; }
$kitUrl = 'https://justdealspromotions.com/kits/' . $kit . '/';

/* ------------------------------ THE PICTURE ------------------------------ */
if (!empty($_GET['img'])) {
    $f = $b !== '' ? card_dir($kit) . '/' . $b . '.jpg' : '';
    if ($f !== '' && is_file($f)) {
        header('Content-Type: image/jpeg');
        header('Cache-Control: public, max-age=86400');
        header('Content-Length: ' . filesize($f));
        readfile($f); exit;
    }
    $cfg = kit_cfg($kit);
    header('Location: ' . $kitUrl . ($cfg['logo'] ?: 'img/favicon.png'), true, 302); exit;
}

$target = $kitUrl . ($b !== '' ? '?b=' . rawurlencode($b) . '&quote=1' : '');

/* People go straight to the quote. Only link-preview fetchers get the preview page: several of them
   follow a meta refresh or a 302 and would then read the store's generic tags instead of these. */
$ua = strtolower((string)($_SERVER['HTTP_USER_AGENT'] ?? ''));
$bot = $ua === '' || preg_match('/bot|crawl|spider|preview|facebookexternalhit|facebot|slack|twitter|linkedin|whatsapp|telegram|discord|skype|microsoft office|outlook|embedly|iframely|microlink|pinterest|vkshare|google-|bingpreview|applebot|mastodon|signal|viber|line\/|kakao|snapchat|redditbot|quora|tumblr|nuzzel|w3c_validator|curl|wget|python|okhttp|go-http|headless/', $ua);
if (!empty($_GET['preview'])) $bot = true;   // ?preview=1 shows exactly what Slack/Teams/iMessage read
if (!$bot) {
    header('Cache-Control: no-store');
    header('Location: ' . $target, true, 302); exit;
}

$cfg = kit_cfg($kit);
$client = $cfg['client'] !== '' ? $cfg['client'] : 'your team';
$sum = [];
if ($b !== '' && is_file(card_dir($kit) . '/' . $b . '.json')) {
    $d = json_decode((string)@file_get_contents(card_dir($kit) . '/' . $b . '.json'), true);
    if (is_array($d)) $sum = $d;
}
if (!$sum && $b !== '' && board_exists($kit, $b)) {
    $d = json_decode((string)@file_get_contents(data_root() . '/' . $kit . '/' . $b . '.json'), true);
    if (is_array($d) && is_array($d['items'] ?? null)) $sum = ['s' => count($d['items'])];
}
$bits = [];
if (!empty($sum['t'])) $bits[] = $sum['t'] . (!empty($sum['cur']) && $sum['cur'] === 'USD' ? ' USD' : '');
if (!empty($sum['n'])) $bits[] = $sum['n'] . ' pieces';
if (!empty($sum['s'])) $bits[] = $sum['s'] . ' style' . ($sum['s'] == 1 ? '' : 's');
$title = 'Branded apparel quote for ' . $client . ($bits ? ' · ' . implode(' · ', $bits) : '');
/* pants and knee pads are supplied blank: only promise the logo where there is one */
$lgTxt = ['some' => 'Your logo on every decorated piece', 'none' => 'Supplied blank, no logo'][$sum['lg'] ?? ''] ?? 'Your logo on every piece';
$desc = $lgTxt . (!empty($sum['pp']) ? ', about ' . $sum['pp'] . ' per person' : '') .
        (($sum['lg'] ?? '') === 'none' ? '. No payment now.' : '. Free proof before anything is made, no payment now.') . ' From Just Deals Promotions.';
$self = 'https://justdealspromotions.com/kits/_api/q.php?k=' . rawurlencode($kit) . ($b !== '' ? '&b=' . rawurlencode($b) : '');
$hasCard = $b !== '' && is_file(card_dir($kit) . '/' . $b . '.jpg');
$img = $hasCard ? $self . '&img=1' : $kitUrl . ($cfg['logo'] ?: 'img/favicon.png');

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');   // same URL, different answer by visitor: never let a proxy cache one for the other
?><!doctype html><html lang="en"><head><meta charset="utf-8">
<title><?= h($title) ?></title>
<meta name="robots" content="noindex">
<meta name="description" content="<?= h($desc) ?>">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Just Deals Promotions">
<meta property="og:title" content="<?= h($title) ?>">
<meta property="og:description" content="<?= h($desc) ?>">
<meta property="og:url" content="<?= h($self) ?>">
<meta property="og:image" content="<?= h($img) ?>">
<?php if ($hasCard): ?><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg"><?php endif; ?>
<meta property="og:image:alt" content="<?= h($client) ?> logo on the quoted products">
<meta name="twitter:card" content="<?= $hasCard ? 'summary_large_image' : 'summary' ?>">
<meta name="twitter:title" content="<?= h($title) ?>">
<meta name="twitter:description" content="<?= h($desc) ?>">
<meta name="twitter:image" content="<?= h($img) ?>">
<?php if (empty($_GET['preview'])): ?><script>location.replace(<?= json_encode($target, JSON_UNESCAPED_SLASHES) ?>);</script><?php endif; ?>
</head><body><p><a href="<?= h($target) ?>"><?= h($title) ?></a></p></body></html>
