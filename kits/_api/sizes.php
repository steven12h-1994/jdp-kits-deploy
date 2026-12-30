<?php
/*
 * JDP employee sizes: one link the buyer forwards, one answer per employee, totals for the buyer (Dec 30 2026).
 *
 * TWO CODES PER LIST
 *   e = employee code. Reads the pieces, sizes, places and due date. Never prices, the reference, the headcount or anyone's answer.
 *   b = buyer code. Reads and manages everything. It is stored only as a hash, so keep it when it is handed out: it cannot be looked up.
 * POST {do:'start', kit, ref, pieces:[{id?,key,name,colour?,each,sizes:[],wsizes?:[],g?}], groups?:[{id,name}], places?:[name], people, due?:'YYYY-MM-DD'}
 *        -> {ok,e,b}
 * GET  ?e=<code>            -> {ok,kit,open,due,groups,places,pieces}
 * POST {do:'answer', e, name, cut:'m'|'w', g?, place?, sizes:{<piece id>:size}, tok?}
 *        -> {ok,tok,late,changed}. tok lets the same person correct their answer. Without it a name already used in that group and place is 409 name_used.
 * GET  ?e=<code>&tok=<tok>  -> also {mine:{...}}: only that person's own answer
 * GET  ?b=<code>            -> {ok, ...list, e, ref, people, answered, left, answers:[...], totals:[...]}
 * POST {do:'remove', b, id} · {do:'set', b, open?:bool, due?, people?}
 * GET  ?list=1&key=<dashboard key>[&kit=] -> every list with its totals, for Steven and the ops agent (no codes)
 * STORAGE <account>/jdp-board-data/_sizes/, above the web root. SAFETY: size and count caps, per-IP budgets, a lock per list so two
 * people answering at once never overwrite each other. Sends no email.
 */
declare(strict_types=1);
const MAX_BODY = 120000; const STARTS_PER_HR = 20; const ANSWERS_PER_HR = 400; const LISTS_PER_KIT = 400; const MAX_ANSWERS = 2000;
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer'); header('X-Robots-Tag: noindex');

function out(int $c, array $p): void { http_response_code($c); echo json_encode($p, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE); exit; }
function bad(string $e, int $c = 400, array $x = []): void { out($c, ['ok' => false, 'error' => $e] + $x); }
function root(): string { return dirname(__DIR__, 3) . '/jdp-board-data'; }
function base(): string { return root() . '/_sizes'; }
function dirok(string $d): bool { return is_dir($d) || (@mkdir($d, 0775, true) && is_dir($d)); }
function slug($s): string { $s = is_scalar($s) ? strtolower(trim((string)$s)) : ''; return preg_match('/^[a-z0-9][a-z0-9_\-]{0,79}$/', $s) ? $s : ''; }
function line1($s, int $m): string { return is_scalar($s) ? trim(mb_substr(trim((string)preg_replace('/[\s\x00-\x1f\x7f]+/u', ' ', (string)$s)), 0, $m)) : ''; }
function rd(string $f): array { $d = is_file($f) ? json_decode((string)@file_get_contents($f), true) : null; return is_array($d) ? $d : []; }
function wr(string $f, array $d): bool { $t = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($t, json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE), LOCK_EX) === false) return false;
    @chmod($t, 0600); if (!@rename($t, $f)) { @unlink($t); return false; } return true; }
function code(int $n): string { $a = 'abcdefghjkmnpqrstuvwxyz23456789'; $s = ''; for ($i = 0; $i < $n; $i++) $s .= $a[random_int(0, 30)]; return $s; }
function okcode($s, int $n): string { return is_string($s) && preg_match('/^[a-z2-9]{' . $n . '}$/', $s) ? $s : ''; }
function rate(string $what, int $max): bool { $d = root() . '/_rate'; if (!dirok($d)) return true;
    $f = $d . '/' . $what . '_' . substr(sha1((string)($_SERVER['REMOTE_ADDR'] ?? '0') . '|' . $what), 0, 24) . '.json'; $n = time();
    $h = array_values(array_filter(rd($f), static fn($t) => is_int($t) && $t > $n - 3600)); if (count($h) >= $max) return false;
    $h[] = $n; @file_put_contents($f, json_encode($h), LOCK_EX); return true; }
function due($s): ?string { $s = is_scalar($s) ? (string)$s : ''; return preg_match('/^(20\d\d)-(\d\d)-(\d\d)$/', $s, $m) && checkdate((int)$m[2], (int)$m[3], (int)$m[1]) ? $s : null; }
function sizeset($a): array { $o = []; foreach (array_slice(is_array($a) ? $a : [], 0, 60) as $s) { $s = line1($s, 16); if ($s !== '' && !in_array($s, $o, true)) $o[] = $s; } return $o; }
function lf(string $e): string { return base() . '/' . $e . '.json'; }
function same(string $n): string { return mb_strtolower((string)preg_replace('/[^\p{L}\p{N}]+/u', '', $n)); }
/* the buyer's code points at the list through its hash */
function byb($s): string { $b = okcode($s, 28); return $b === '' ? '' : okcode(rd(base() . '/_b/' . hash('sha256', $b) . '.json')['e'] ?? '', 16); }
/* change a list while holding its lock; $fn gets the list by reference and returns the reply */
function change(string $e, callable $fn): void { $h = @fopen(base() . '/' . $e . '.lock', 'c'); if (!$h || !flock($h, LOCK_EX)) bad('busy', 503);
    $l = rd(lf($e)); if (!$l) bad('not_found', 404); $r = $fn($l); if (!wr(lf($e), $l)) bad('could not save', 500); flock($h, LOCK_UN); fclose($h); out(200, ['ok' => true] + $r); }
/* what an employee may see */
function pub(array $l): array { return ['kit' => $l['kit'], 'open' => (bool)$l['open'], 'due' => $l['due'], 'groups' => $l['groups'], 'places' => $l['places'],
    'pieces' => array_map(static fn($p) => array_intersect_key($p, array_flip(['id', 'key', 'name', 'colour', 'each', 'sizes', 'wsizes', 'g'])), $l['pieces'])]; }
function mine(array $a): array { return array_intersect_key($a, array_flip(['name', 'cut', 'g', 'place', 'sizes', 't'])); }
/* the cut a person actually gets: a piece with no women's sizes comes in one cut for everyone */
function cutof(array $p, array $a): string { return $a['cut'] === 'w' && !empty($p['wsizes']) ? 'w' : 'm'; }
function totals(array $l): array { $T = [];
    foreach ($l['pieces'] as $pi => $p) { $M = [];
        foreach ($l['answers'] as $a) { $s = $a['sizes'][$p['id']] ?? null; if ($s === null) continue; $c = cutof($p, $a); $k = $a['place'] . "\t" . $c . "\t" . $s; $M[$k] = ($M[$k] ?? 0) + 1; }
        foreach ($M as $k => $n) { [$pl, $c, $s] = explode("\t", (string)$k); $o = array_search($s, $c === 'w' ? $p['wsizes'] : $p['sizes'], true);
            $T[] = ['id' => $p['id'], 'key' => $p['key'], 'name' => $p['name'], 'colour' => $p['colour'], 'g' => $p['g'], 'place' => $pl, 'cut' => $c, 'size' => $s, 'people' => $n, 'pieces' => $n * $p['each'], '_' => [$pi, $pl, $c, $o === false ? 99 : $o]]; } }
    usort($T, static fn($a, $b) => $a['_'] <=> $b['_']); return array_map(static function ($x) { unset($x['_']); return $x; }, $T); }
function full(array $l): array { $n = count($l['answers']); return pub($l) + ['ref' => $l['ref'], 'people' => $l['people'], 'answered' => $n, 'left' => max(0, $l['people'] - $n), 'started' => $l['t'], 'totals' => totals($l),
    'answers' => array_map(static fn($a) => ['id' => $a['id'], 'late' => !empty($a['late'])] + mine($a), array_values($l['answers']))]; }

$m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($m === 'GET') {
    if (!empty($_GET['list'])) {
        $kf = root() . '/_events/.key'; $key = is_file($kf) ? trim((string)@file_get_contents($kf)) : ''; $g = is_string($_GET['key'] ?? null) ? $_GET['key'] : '';
        if (strlen($key) < 32 || !hash_equals($key, $g)) bad('forbidden', 403);
        $k = slug($_GET['kit'] ?? ''); $o = [];
        foreach (glob(base() . '/*.json') ?: [] as $f) { $l = rd($f); if ($l && ($k === '' || $l['kit'] === $k)) $o[] = full($l); }
        usort($o, static fn($a, $b) => $b['started'] <=> $a['started']); out(200, ['ok' => true, 'n' => count($o), 'lists' => array_slice($o, 0, 200)]);
    }
    if (isset($_GET['b'])) { $e = byb($_GET['b']); $l = $e === '' ? [] : rd(lf($e)); if (!$l) bad('not_found', 404); out(200, ['ok' => true, 'e' => $e] + full($l)); }
    $e = okcode($_GET['e'] ?? '', 16); $l = $e === '' ? [] : rd(lf($e)); if (!$l) bad('not_found', 404);
    $r = pub($l); $tok = okcode($_GET['tok'] ?? '', 24);
    if ($tok !== '') { $h = hash('sha256', $tok); foreach ($l['answers'] as $a) if (hash_equals($a['h'], $h)) $r['mine'] = mine($a); }
    out(200, ['ok' => true] + $r);
}
if ($m !== 'POST') bad('method', 405);
$raw = (string)file_get_contents('php://input', false, null, 0, MAX_BODY + 1); if (strlen($raw) > MAX_BODY) bad('too large', 413);
$in = json_decode($raw, true); if (!is_array($in)) bad('json');
$do = is_string($in['do'] ?? null) ? $in['do'] : '';

if ($do === 'start') {
    $k = slug($in['kit'] ?? ''); if ($k === '') bad('kit required');
    if (!is_file(dirname(__DIR__) . '/' . $k . '/index.html')) bad('no such store', 404);
    $G = []; foreach (array_slice((array)($in['groups'] ?? []), 0, 12) as $x) { $i = is_array($x) ? slug($x['id'] ?? '') : ''; $n = is_array($x) ? line1($x['name'] ?? '', 60) : ''; if ($i !== '' && $n !== '') $G[$i] = ['id' => $i, 'name' => $n]; }
    $P = []; foreach ((array)($in['pieces'] ?? []) as $x) {
        if (count($P) >= 60) bad('too many pieces'); if (!is_array($x)) bad('piece');
        $key = line1($x['key'] ?? '', 80); $id = line1($x['id'] ?? $key, 80); $n = line1($x['name'] ?? '', 120); $s = sizeset($x['sizes'] ?? null); $g = slug($x['g'] ?? '');
        if (!preg_match('/^[a-z0-9_@#\-]+$/i', $id) || $n === '' || !$s) bad('piece needs an id or key, a name and sizes', 400, ['piece' => $id]);
        if (isset($P[$id])) bad('two pieces share an id', 400, ['piece' => $id]); if ($g !== '' && !isset($G[$g])) bad('piece names an unknown group', 400, ['piece' => $id]);
        $P[$id] = ['id' => $id, 'key' => $key, 'name' => $n, 'colour' => line1($x['colour'] ?? '', 60), 'each' => max(1, min(99, (int)($x['each'] ?? 1))), 'sizes' => $s, 'wsizes' => sizeset($x['wsizes'] ?? null), 'g' => $g];
    }
    if (!$P) bad('no pieces');
    $L = []; foreach (array_slice((array)($in['places'] ?? []), 0, 60) as $x) { $x = line1(is_array($x) ? ($x['name'] ?? '') : $x, 80); if ($x !== '' && !in_array($x, $L, true)) $L[] = $x; }
    $n = (int)($in['people'] ?? 0); if ($n < 1 || $n > 5000) bad('people must be 1 to 5000');
    $d = null; if (!empty($in['due'])) { $d = due($in['due']); if ($d === null) bad('due must be YYYY-MM-DD'); }
    if (!rate('szs', STARTS_PER_HR)) bad('too many', 429);
    if (!dirok(base() . '/_b') || !dirok(base() . '/_k/' . $k)) bad('storage', 500);
    if (count(glob(base() . '/_k/' . $k . '/*') ?: []) >= LISTS_PER_KIT) bad('too many lists', 507);
    $e = code(16); $b = code(28);
    $l = ['kit' => $k, 'ref' => line1($in['ref'] ?? '', 60), 't' => time(), 'open' => true, 'due' => $d, 'people' => $n, 'groups' => array_values($G), 'places' => $L, 'pieces' => array_values($P), 'answers' => []];
    if (!wr(lf($e), $l) || !wr(base() . '/_b/' . hash('sha256', $b) . '.json', ['e' => $e])) bad('could not save', 500);
    @touch(base() . '/_k/' . $k . '/' . $e); out(200, ['ok' => true, 'e' => $e, 'b' => $b]);
}
if ($do === 'answer') {
    $e = okcode($in['e'] ?? '', 16); if ($e === '' || !is_file(lf($e))) bad('not_found', 404);
    $name = line1($in['name'] ?? '', 80); if (mb_strlen(same($name)) < 2) bad('name');
    $cut = $in['cut'] ?? 'm'; if ($cut !== 'm' && $cut !== 'w') bad('cut'); $tok = okcode($in['tok'] ?? '', 24);
    if (!rate('sza', ANSWERS_PER_HR)) bad('too many', 429);
    change($e, static function (array &$l) use ($in, $name, $cut, $tok): array {
        if (!$l['open']) bad('closed', 409);
        $g = slug($in['g'] ?? ''); $gs = array_column($l['groups'], 'id'); if ($gs && !in_array($g, $gs, true)) { if (count($gs) === 1) $g = $gs[0]; else bad('group'); } if (!$gs) $g = '';
        $pl = line1($in['place'] ?? '', 80); if ($l['places'] && !in_array($pl, $l['places'], true)) { if (count($l['places']) === 1) $pl = $l['places'][0]; else bad('place'); } if (!$l['places']) $pl = '';
        $S = is_array($in['sizes'] ?? null) ? $in['sizes'] : []; $Z = []; $miss = [];
        foreach ($l['pieces'] as $p) { if ($p['g'] !== '' && $p['g'] !== $g) continue; $s = line1($S[$p['id']] ?? '', 16);
            if (!in_array($s, cutof($p, ['cut' => $cut]) === 'w' ? $p['wsizes'] : $p['sizes'], true)) $miss[] = $p['id']; else $Z[$p['id']] = $s; }
        if ($miss) bad('sizes', 400, ['pieces' => $miss]);
        $at = -1; $used = false; $h = $tok === '' ? '' : hash('sha256', $tok);
        foreach ($l['answers'] as $i => $a) { if ($h !== '' && hash_equals($a['h'], $h)) $at = $i; elseif (same($a['name']) === same($name) && $a['g'] === $g && $a['place'] === $pl) $used = true; }
        if ($used) bad('name_used', 409);
        $late = $l['due'] !== null && (new DateTime('now', new DateTimeZone('America/Vancouver')))->format('Y-m-d') > $l['due'];
        $A = ['name' => $name, 'cut' => $cut, 'g' => $g, 'place' => $pl, 'sizes' => $Z, 't' => time(), 'late' => $late];
        if ($at >= 0) { $l['answers'][$at] = $A + $l['answers'][$at]; return ['tok' => $tok, 'late' => $late, 'changed' => true]; }
        if (count($l['answers']) >= min(MAX_ANSWERS, max(20, $l['people'] * 2))) bad('full', 409);
        $tok = code(24); $l['answers'][] = $A + ['id' => code(8), 'h' => hash('sha256', $tok)]; return ['tok' => $tok, 'late' => $late, 'changed' => false];
    });
}
if ($do === 'remove' || $do === 'set') {
    $e = byb($in['b'] ?? ''); if ($e === '') bad('not_found', 404);
    change($e, static function (array &$l) use ($in, $do, $e): array {
        if ($do === 'remove') { $n = count($l['answers']); $l['answers'] = array_values(array_filter($l['answers'], static fn($a) => $a['id'] !== ($in['id'] ?? ''))); if (count($l['answers']) === $n) bad('no such answer', 404); }
        else { if (isset($in['open'])) $l['open'] = (bool)$in['open'];
            if (array_key_exists('due', $in)) { $d = $in['due'] ? due($in['due']) : null; if ($in['due'] && $d === null) bad('due must be YYYY-MM-DD'); $l['due'] = $d; }
            if (isset($in['people'])) { $n = (int)$in['people']; if ($n < 1 || $n > 5000) bad('people must be 1 to 5000'); $l['people'] = $n; } }
        return ['e' => $e] + full($l); });
}
bad('do');
