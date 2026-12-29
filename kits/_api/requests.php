<?php
/*
 * JDP store requests: our own copy of every form a customer sends (Dec 29 2026).
 *
 * WHY: every store form went to one outside form service and nowhere else. If that service failed, the request was
 * gone and nobody knew. Now the store saves the request here FIRST, then calls the service, then reports back.
 *   POST {kit,id,kind,p:{fields},q:{order},pf:{proof},i} -> save it    {ok,id}   kinds: quote, approve, proof, proof_change, ask, checkout
 *   POST {kit,id,st:'sent'}                    -> the service took it  {ok}
 *   POST {kit,id,st:'fail'|'unconfirmed'}      -> error / no answer: this server emails Steven itself  {ok,mailed}
 *   A request nobody reported back on (tab closed, connection lost) is emailed by the next visit to any store.
 *   GET  ?kit=<slug>&last=1[&us=1]             -> the last order, for "Order again". Items, headcount, total and date
 *                                                 only: never a name, email, company, note or margin.
 *   GET  ?list=1&key=<dashboard key>[&kit=][&days=30]  -> every request in full, for Steven and the ops agent
 * STORAGE <account>/jdp-board-data/_requests/<kit>/<id>.json, above the web root like the boards.
 * SAFETY: email goes to ONE fixed address; per-IP budget; size and count caps; nothing is ever deleted.
 */
declare(strict_types=1);
const TO = 'steven@justdealspromotions.com';
const MAX_BODY = 400000; const SAVES_PER_HR = 60; const MAIL_PER_DAY = 80; const WAIT = 240;
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');

function out(int $c, array $p): void { http_response_code($c); echo json_encode($p, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); exit; }
function root(): string { return dirname(__DIR__, 3) . '/jdp-board-data'; }
function dirok(string $d): bool { return is_dir($d) || (@mkdir($d, 0775, true) && is_dir($d)); }
function slug($s): string { $s = strtolower(trim((string)$s)); return preg_match('/^[a-z0-9][a-z0-9_\-]{0,79}$/', $s) ? $s : ''; }
function rid($s): string { $s = strtolower(trim((string)$s)); return preg_match('/^[a-z0-9][a-z0-9\-]{5,59}$/', $s) ? $s : ''; }
function rd(string $f): array { $d = is_file($f) ? json_decode((string)@file_get_contents($f), true) : null; return is_array($d) ? $d : []; }
function wr(string $f, array $d): bool { $t = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($t, json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE), LOCK_EX) === false) return false;
    @chmod($t, 0600); if (!@rename($t, $f)) { @unlink($t); return false; } return true; }
function rate_ok(): bool { $d = root() . '/_rate'; if (!dirok($d)) return true;
    $f = $d . '/rq_' . substr(sha1((string)($_SERVER['REMOTE_ADDR'] ?? '0') . '|rq'), 0, 24) . '.json'; $n = time();
    $h = array_values(array_filter(rd($f), static fn($t) => is_int($t) && $t > $n - 3600)); if (count($h) >= SAVES_PER_HR) return false;
    $h[] = $n; @file_put_contents($f, json_encode($h), LOCK_EX); return true; }
/* requests still waiting to hear what happened: "<kit>/<id>" => time */
function open_set(string $k, ?int $t): void { $f = root() . '/_requests/_open.json'; $h = @fopen($f, 'c+'); if (!$h) return; flock($h, LOCK_EX);
    $o = json_decode((string)stream_get_contents($h), true); if (!is_array($o)) $o = []; if ($t === null) unset($o[$k]); else $o[$k] = $t;
    ftruncate($h, 0); rewind($h); fwrite($h, json_encode($o, JSON_UNESCAPED_SLASHES)); fflush($h); flock($h, LOCK_UN); fclose($h); }
/* one line, no control characters: safe in a mail header */
function line1($s, int $m = 200): string { return trim(mb_substr((string)preg_replace('/\s+/u', ' ', (string)preg_replace('/[\x00-\x1f\x7f]/u', ' ', (string)$s)), 0, $m)); }

function mail_it(array &$r): bool {
    if (!empty($r['mailed'])) return true;
    $c = root() . '/_requests/_mail_' . gmdate('Ymd') . '.n'; $n = is_file($c) ? (int)@file_get_contents($c) : 0; if ($n >= MAIL_PER_DAY) return false;
    $p = $r['p'] ?? []; $s = '[Backup] ' . line1($p['_subject'] ?? ('Store request: ' . $r['kit']));
    $L = ['This request came through the store\'s own backup, because the form service did not confirm it.', 'Reference: ' . line1($p['reference'] ?? $r['id'], 60) . '. If you already have an email with this reference, it is the same request.', '', 'Store: https://justdealspromotions.com/kits/' . $r['kit'] . '/'];
    foreach ($p as $k => $v) if ($k[0] !== '_') $L[] = "\n" . strtoupper(str_replace('_', ' ', $k)) . ":\n" . $v;
    $rt = filter_var($p['email'] ?? '', FILTER_VALIDATE_EMAIL) ? $p['email'] : TO;
    $body = chunk_split(base64_encode(implode("\n", $L)));
    $ok = function_exists('mail') && @mail(TO, '=?UTF-8?B?' . base64_encode($s) . '?=', $body,
        "From: JDP Store Requests <alerts@justdealspromotions.com>\r\nReply-To: " . $rt . "\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64", '-falerts@justdealspromotions.com');
    if ($ok) { $r['mailed'] = time(); @file_put_contents($c, (string)($n + 1), LOCK_EX); }
    return $ok;
}
function sweep(): void { $f = root() . '/_requests/_open.json'; $o = rd($f); $now = time(); $n = 0;
    foreach ($o as $k => $t) { if ((int)$t > $now - WAIT || ++$n > 3) continue; open_set($k, null);     // claimed: a second visitor will not mail it again
        $rf = root() . '/_requests/' . $k . '.json'; $r = rd($rf); if (!$r || ($r['st'] ?? '') === 'sent') continue;
        $r['st'] = 'unconfirmed'; if (!mail_it($r) && (int)$r['t'] > $now - 86400) open_set($k, $now); wr($rf, $r); } }

$m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($m === 'GET') {
    if (!empty($_GET['list'])) {
        $kf = root() . '/_events/.key'; $key = is_file($kf) ? trim((string)@file_get_contents($kf)) : ''; $g = (string)($_GET['key'] ?? '');
        if (strlen($key) < 32 || !hash_equals($key, $g)) out(403, ['ok' => false, 'error' => 'forbidden']);
        $since = time() - 86400 * max(1, min(400, (int)($_GET['days'] ?? 30))); $k = slug($_GET['kit'] ?? ''); $o = [];
        foreach (glob(root() . '/_requests/' . ($k ?: '*') . '/*.json') ?: [] as $f) { if (basename($f)[0] === '_') continue; $r = rd($f); if ($r && (int)($r['t'] ?? 0) >= $since) $o[] = $r; }
        usort($o, static fn($a, $b) => $b['t'] <=> $a['t']); out(200, ['ok' => true, 'n' => count($o), 'requests' => array_slice($o, 0, 300)]);
    }
    $k = slug($_GET['kit'] ?? ''); if ($k === '') out(400, ['ok' => false]);
    $us = !empty($_GET['us']) ? 1 : 0; $L = rd(root() . '/_requests/' . $k . '/_last' . ($us ? '_us' : '') . '.json');
    echo json_encode(['ok' => true, 'last' => $L ?: null], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if (function_exists('fastcgi_finish_request')) @fastcgi_finish_request();
    try { sweep(); } catch (\Throwable $e) { } exit;
}
if ($m !== 'POST') out(405, ['ok' => false]);
$raw = (string)file_get_contents('php://input', false, null, 0, MAX_BODY + 1); if (strlen($raw) > MAX_BODY) out(413, ['ok' => false, 'error' => 'too large']);
$in = json_decode($raw, true); if (!is_array($in)) out(400, ['ok' => false, 'error' => 'json']);
$k = slug($in['kit'] ?? ''); $id = rid($in['id'] ?? ''); if ($k === '' || $id === '') out(400, ['ok' => false, 'error' => 'kit and id required']);
if (!is_file(dirname(__DIR__) . '/' . $k . '/index.html')) out(404, ['ok' => false, 'error' => 'no such store']);
$dir = root() . '/_requests/' . $k; $f = $dir . '/' . $id . '.json';
$st = (string)($in['st'] ?? '');
if ($st !== '') {
    $r = rd($f); if (!$r) out(404, ['ok' => false, 'error' => 'not saved']);
    if ($st === 'sent') { $r['st'] = 'sent'; wr($f, $r); open_set("$k/$id", null); out(200, ['ok' => true]); }
    if ($st === 'fail' || $st === 'unconfirmed') { if (($r['st'] ?? '') === 'sent') out(200, ['ok' => true, 'mailed' => false, 'was' => 'sent']);
        $r['st'] = $st; $ok = mail_it($r); wr($f, $r); open_set("$k/$id", $ok ? null : time()); out(200, ['ok' => true, 'mailed' => $ok]); }
    out(400, ['ok' => false]);
}
if (!rate_ok()) out(429, ['ok' => false, 'error' => 'too many']);
$p = $in['p'] ?? null; if (!is_array($p) || !$p) out(400, ['ok' => false, 'error' => 'empty']);
if (!dirok($dir)) out(500, ['ok' => false]);
if (count(glob($dir . '/*.json') ?: []) > 2000) out(507, ['ok' => false]);
$P = []; foreach (array_slice($p, 0, 24, true) as $a => $v) if (is_scalar($v) && preg_match('/^[a-z0-9_]{1,40}$/i', (string)$a)) $P[(string)$a] = mb_substr((string)$v, 0, 60000);
$old = rd($f); if ($old && ($old['st'] ?? '') === 'sent') out(200, ['ok' => true, 'id' => $id, 'dup' => true]);
$r = ['kit' => $k, 'id' => $id, 'kind' => line1($in['kind'] ?? '', 24), 't' => time(), 'st' => 'saved', 'p' => $P]; $staff = !empty($in['i']); if ($staff) $r['staff'] = 1;
/* the proof they saw: which artwork (and its version), where, how big, which colours, on which garments. Kept as it was approved. */
if (is_array($in['pf'] ?? null)) { $j = json_encode($in['pf'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); if ($j !== false && strlen($j) <= 60000) $r['proof'] = json_decode($j, true); }
$q = $in['q'] ?? null; $Q = null;
if (is_array($q) && is_array($q['items'] ?? null) && $q['items'] && count($q['items']) <= 120) {
    $I = []; foreach ($q['items'] as $a => $c) { if (!is_array($c) || !preg_match('/^[a-z0-9_@#\-]{1,80}$/i', (string)$a)) continue; unset($c['note'], $c['note0'], $c['why']); $I[(string)$a] = $c; }
    $G = []; foreach (array_slice((array)($q['g'] ?? []), 0, 6) as $x) if (is_array($x)) $G[] = ['p' => slug($x['p'] ?? ''), 'n' => max(0, min(99999, (int)($x['n'] ?? 0)))];
    if ($I) $Q = ['t' => $r['t'], 'items' => $I, 'g' => $G, 'hc' => max(0, min(99999, (int)($q['hc'] ?? 0))), 'pcs' => max(0, (int)($q['pcs'] ?? 0)), 'total' => round(max(0, min(1e8, (float)($q['total'] ?? 0))), 2)];
    if ($Q) $r['q'] = $Q;
}
if (!wr($f, $r)) out(500, ['ok' => false, 'error' => 'could not save']);
if (!$staff && $Q && $k !== 'demo') wr($dir . '/_last' . (!empty($q['us']) ? '_us' : '') . '.json', $Q);
open_set("$k/$id", time());
out(200, ['ok' => true, 'id' => $id]);
