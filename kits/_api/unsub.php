<?php
/*
 * JDP newsletter unsubscribe -- /kits/_api/unsub.php (the mirror does not copy .php outside _api)?c=<token>[&ed=<edition>]
 *
 *   POST  (RFC 8058 one-click: body "List-Unsubscribe=One-Click", sent by Gmail/Yahoo/Outlook)
 *         -> 200 text/plain "unsubscribed", token recorded (via=one-click)
 *   GET   -> a short "You're unsubscribed" page. The page itself confirms with a POST on load
 *         (via=page), with a visible button as the no-JavaScript fallback.
 *         WHY the GET alone does not record: corporate link scanners (Outlook Safe Links, Mimecast,
 *         Proofpoint, Barracuda) fetch every link in an email with a plain GET before a human ever
 *         sees it. Recording on GET would silently unsubscribe whole companies. Scanners do not POST
 *         and almost never run page script, so POST is the human/mailbox signal. Every GET is still
 *         logged as a view, so nothing is invisible.
 *   GET   ?list=1&key=<k>[&since=<unix>]   -> JSON feed for Ops (same key as events.php ?signals=1)
 *         {ok, n, unsubs:[{c, t, t0, via, ed, n}], views_n}
 *   GET   ?probe=1                          -> {ok, build}
 *
 * STORAGE  <account>/jdp-board-data/_nl/unsub.json   (one locked state file: token -> record)
 *          <account>/jdp-board-data/_nl/unsub.jsonl  (append-only log of every hit)
 *          Above the document root, never served. No email addresses are stored: the token is all
 *          we keep, and Ops owns the token -> person mapping.
 * Unsubscribes are permanent here: there is no resubscribe path on this endpoint.
 */

declare(strict_types=1);

const BUILD = 'unsub-r2';
const HITS_PER_HOUR = 120;          // per IP; a mail provider's POST fleet stays far below this
const MAX_TOKENS = 200000;

header('Cache-Control: no-store, no-cache, max-age=0');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function data_root(): string { return dirname(__DIR__, 3) . '/jdp-board-data'; }
function ensure_dir(string $d): bool { return is_dir($d) || (@mkdir($d, 0775, true) && is_dir($d)); }

function secret(): string {                                  // shared with kits/_api/events.php
    $f = data_root() . '/_events/.key';
    if (is_file($f)) { $k = trim((string)@file_get_contents($f)); if (strlen($k) >= 32) return $k; }
    ensure_dir(dirname($f));
    $k = bin2hex(random_bytes(24));
    @file_put_contents($f, $k, LOCK_EX); @chmod($f, 0600);
    return $k;
}
function key_ok(): bool { $k = (string)($_GET['key'] ?? ''); return $k !== '' && hash_equals(secret(), $k); }

function tok(?string $s): string {
    $s = trim((string)$s);
    return preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{2,63}$/', $s) ? $s : '';
}
function ed(?string $s): string {
    $s = strtolower(trim((string)$s));
    return preg_match('/^[a-z0-9][a-z0-9_-]{0,31}$/', $s) ? $s : '';
}

function rate_ok(): bool {
    $dir = data_root() . '/_rate';
    if (!ensure_dir($dir)) return true;
    $f = $dir . '/nl_' . substr(sha1((string)($_SERVER['REMOTE_ADDR'] ?? '0') . '|nl'), 0, 24) . '.json';
    $now = time(); $hits = [];
    if (is_file($f)) { $d = json_decode((string)@file_get_contents($f), true); if (is_array($d)) $hits = $d; }
    $hits = array_values(array_filter($hits, static fn($t) => is_int($t) && $t > $now - 3600));
    if (count($hits) >= HITS_PER_HOUR) return false;
    $hits[] = $now; @file_put_contents($f, json_encode($hits), LOCK_EX);
    return true;
}

function log_hit(array $row): void {
    $dir = data_root() . '/_nl';
    if (!ensure_dir($dir)) return;
    @file_put_contents($dir . '/unsub.jsonl', json_encode($row, JSON_UNESCAPED_SLASHES) . "\n", FILE_APPEND | LOCK_EX);
}

/* Record one unsubscribe. Returns true when stored (or already stored). */
function record(string $c, string $via, string $ed): bool {
    $dir = data_root() . '/_nl';
    if (!ensure_dir($dir)) return false;
    $fh = @fopen($dir . '/unsub.json', 'c+');
    if (!$fh) return false;
    flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh);
    $st = $raw ? json_decode($raw, true) : null;
    if (!is_array($st)) $st = [];
    $now = time();
    if (isset($st[$c])) {
        $st[$c]['t'] = $now; $st[$c]['n'] = (int)($st[$c]['n'] ?? 1) + 1;
        if ($ed !== '' && empty($st[$c]['ed'])) $st[$c]['ed'] = $ed;
    } elseif (count($st) < MAX_TOKENS) {
        $st[$c] = ['t0' => $now, 't' => $now, 'via' => $via, 'ed' => $ed, 'n' => 1];
    }
    ftruncate($fh, 0); rewind($fh);
    $ok = fwrite($fh, json_encode($st, JSON_UNESCAPED_SLASHES)) !== false;
    fflush($fh); flock($fh, LOCK_UN); fclose($fh);
    return $ok;
}

function page(string $c, string $ed, bool $done): void {
    header('Content-Type: text/html; charset=utf-8');
    $self = (string)($_SERVER['SCRIPT_NAME'] ?? '/kits/_api/unsub.php') . '?c=' . rawurlencode($c) . ($ed !== '' ? '&ed=' . rawurlencode($ed) : '');
    $h = static fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
       . '<meta name="robots" content="noindex,nofollow"><title>Unsubscribe · Just Deals Promotions</title>'
       . '<style>body{margin:0;font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;background:#f4f5f7;color:#1d2430}'
       . '.c{max-width:460px;margin:12vh auto 0;background:#fff;border-radius:14px;padding:34px 30px;box-shadow:0 2px 14px rgba(20,30,50,.08)}'
       . 'h1{font-size:22px;margin:0 0 10px}p{margin:0 0 12px;color:#4a5361}.s{font-size:13px;color:#7a8290;margin-top:22px}'
       . 'button{font:inherit;font-weight:600;background:#1d2430;color:#fff;border:0;border-radius:9px;padding:11px 18px;cursor:pointer}'
       . '.ok{display:none}.done .ok{display:block}.done .ask{display:none}a{color:#1d2430}</style></head>'
       . '<body><div class="c' . ($done ? ' done' : '') . '" id="c">'
       . '<div class="ok"><h1>You’re unsubscribed</h1><p>You won’t get the Just Deals Promotions newsletter again.</p>'
       . '<p>Anything already in progress with us, like a quote or an order, isn’t affected.</p></div>'
       . '<div class="ask"><h1>Unsubscribe from our newsletter</h1><p>Press the button and you won’t get it again.</p>'
       . '<form method="post" action="' . $h($self) . '"><input type="hidden" name="List-Unsubscribe" value="One-Click">'
       . '<input type="hidden" name="via" value="page"><button type="submit">Unsubscribe</button></form></div>'
       . '<p class="s">Just Deals Promotions · Toronto, Ontario · <a href="https://justdealspromotions.com/">justdealspromotions.com</a></p>'
       . '</div>';
    /* r2 (Nov 30 2026): NO auto-confirm on load. nl-dec01 proved that some corporate link scanners DO run page
       script: ~115 tokens were "unsubscribed" in bursts of dozens per minute, each burst within seconds of a send
       wave. A human now presses the button (one page, one click: CASL / CAN-SPAM compliant). Header unsubscribes
       go through SES one-click and never touch this page. */
    echo '</body></html>';
    exit;
}

/* ---------------- dispatch ---------------- */

$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET' && isset($_GET['probe'])) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => true, 'build' => BUILD, 'store' => is_writable(data_root()) || ensure_dir(data_root() . '/_nl')]);
    exit;
}

if ($method === 'GET' && isset($_GET['list'])) {
    header('Content-Type: application/json; charset=utf-8');
    if (!key_ok()) { http_response_code(403); echo json_encode(['ok' => false, 'error' => 'key']); exit; }
    $since = (int)($_GET['since'] ?? 0);
    $st = json_decode((string)@file_get_contents(data_root() . '/_nl/unsub.json'), true);
    $rows = [];
    if (is_array($st)) foreach ($st as $c => $r) {
        if ((int)($r['t0'] ?? 0) < $since) continue;
        $rows[] = ['c' => (string)$c, 't0' => (int)($r['t0'] ?? 0), 't' => (int)($r['t'] ?? 0),
                   'via' => (string)($r['via'] ?? ''), 'ed' => (string)($r['ed'] ?? ''), 'n' => (int)($r['n'] ?? 1)];
    }
    usort($rows, static fn($a, $b) => $a['t0'] <=> $b['t0']);
    /* burst = other unsubscribes within 30 s of this one. People don't unsubscribe three-to-a-minute; a scanner
       detonating a just-delivered batch does. suspect=1 -> treat as machine, not a person's choice (r2). */
    $ts = array_column($rows, 't0');
    foreach ($rows as $i => $r) { $b = 0; foreach ($ts as $j => $t) if ($j !== $i && abs($t - $r['t0']) <= 30) $b++;
        $rows[$i]['burst'] = $b; $rows[$i]['suspect'] = ($b >= 2 && $r['via'] === 'page') ? 1 : 0; }
    $views = 0;
    $lf = data_root() . '/_nl/unsub.jsonl';
    if (is_file($lf) && filesize($lf) < 20 * 1024 * 1024) $views = substr_count((string)@file_get_contents($lf), '"ev":"view"');
    echo json_encode(['ok' => true, 'build' => BUILD, 'n' => count($rows), 'unsubs' => $rows, 'views_n' => $views], JSON_UNESCAPED_SLASHES);
    exit;
}

$c  = tok($_GET['c'] ?? ($_POST['c'] ?? ''));
$ed = ed($_GET['ed'] ?? ($_POST['ed'] ?? ''));
$ua = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 160);
$ip = substr(sha1((string)($_SERVER['REMOTE_ADDR'] ?? '')), 0, 12);

if ($method === 'HEAD') { http_response_code($c !== '' ? 200 : 400); exit; }

if ($method === 'POST') {
    header('Content-Type: text/plain; charset=utf-8');
    if ($c === '') { http_response_code(400); echo 'missing token'; exit; }
    if (!rate_ok()) { http_response_code(429); echo 'slow down'; exit; }
    $via = (($_POST['via'] ?? '') === 'page') ? 'page' : 'one-click';
    $ok = record($c, $via, $ed);
    log_hit(['t' => time(), 'ev' => 'unsub', 'c' => $c, 'via' => $via, 'ed' => $ed, 'ip' => $ip, 'ua' => $ua, 'ok' => $ok]);
    if (!$ok) { http_response_code(503); echo 'try again'; exit; }
    // A browser form post (no-JS fallback) gets the confirmation page; mail providers get plain 200.
    if ($via === 'page' && stripos((string)($_SERVER['HTTP_ACCEPT'] ?? ''), 'text/html') !== false) page($c, $ed, true);
    http_response_code(200); echo 'unsubscribed'; exit;
}

if ($method === 'GET') {
    if ($c === '') {
        http_response_code(400); header('Content-Type: text/plain; charset=utf-8');
        echo 'This unsubscribe link is incomplete. Reply to the email with "unsubscribe" and we will remove you.'; exit;
    }
    if (rate_ok()) log_hit(['t' => time(), 'ev' => 'view', 'c' => $c, 'ed' => $ed, 'ip' => $ip, 'ua' => $ua]);
    page($c, $ed, false);
}

http_response_code(405); header('Allow: GET, POST, HEAD'); exit;
