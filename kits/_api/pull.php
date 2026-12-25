<?php
/*
 * JDP instant kit publish -- copy ONE company store from GitHub onto the live site right now.
 *
 * WHY THIS EXISTS (Nov 16 2026, Keurig Dr Pepper Canada shipped as a 404)
 * The GitHub -> SiteGround mirror is a cron that re-copies the WHOLE kits/ tree, alphabetically,
 * about one kit per second, with no change detection. A full pass takes ~27 min (most of the first
 * 11 min is _catalog/img), and passes can be hours apart. A brand-new kit therefore waited 30-120 min
 * depending on where its slug sorts, while the store email went out 4 min after the push.
 * This endpoint publishes one kit in seconds; the mirror's next pass rewrites identical bytes.
 *
 * ENDPOINTS
 *   GET  ?probe=1                                  -> capability check (outbound HTTPS, write access)
 *   GET  ?slug=<slug>                              -> list kits/<slug> via the GitHub API at main, sync
 *   POST {slug, sha, files:[{p:"img/x.png", s:"<blob sha>"}]}
 *                                                  -> sync the given files at commit <sha> (no API calls)
 *   -> {ok, slug, sha, written:[..], same:N, failed:[..]}
 *
 *   GET  ?changed=1   (or from cron: php pull.php)  -> copy every file that changed on main since the last run, in every folder,
 *                                                  shared ones included (_app, _catalog, _api ...). Nothing new = one tiny request, no writes.
 *   GET  ?status=1                                 -> last commit copied, files still waiting
 *
 * SINCE Dec 25 2026 (r2). The two cron jobs that re-copied everything (jdp_pull, jdp_kits_pull) were deleted because they used up the
 * SiteGround plan. This replaces them: it asks GitHub which files changed and copies only those. State: jdp-board-data/_pull/_changed.json.
 * Also closed: the POST mode fetched at whatever commit the caller named, and GitHub serves commits from anyone's fork under this repo's
 * address, so a stranger could have published their own page. Every mode now reads the current main branch and nothing else.
 *
 * SAFETY (public endpoint, so it can ONLY ever reproduce what is already in the public repo):
 *  - content is fetched from raw.githubusercontent.com pinned to a commit sha and its git blob sha
 *    is re-computed and must match before anything is written; a caller cannot inject bytes
 *  - writes only under public_html/kits/<slug>/; slug must be a real kit slug; shared folders only through ?changed=1
 *  - path whitelist (no .., no dotfiles, extension whitelist, depth <= 3), file and count caps
 *  - atomic temp+rename writes; never deletes anything
 *  - per-IP rate budget
 */

declare(strict_types=1);
@set_time_limit(150);

const OWNER = 'steven12h-1994';
const REPO  = 'jdp-kits-deploy';
const MAX_FILES   = 400;
const MAX_BYTES   = 12 * 1024 * 1024;
const CALLS_PER_HR = 60;     // per IP
const BASE = '236e722668ab71b9c577816bfb9dafa8a34afb71';   // Dec 23 2026: the last commit the old job is known to have copied in full
const RUN_FILES = 400; const RUN_SECS = 110; const RUN_API = 40;
const EXT_OK = ['html','htm','json','png','jpg','jpeg','webp','gif','svg','css','js','txt','ico','avif','mp4','webm'];

if (PHP_SAPI !== 'cli') { header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff'); }

function out(int $code, array $p): void {
    if (PHP_SAPI !== 'cli') http_response_code($code);
    echo json_encode($p, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
function kits_dir(): string { return dirname(__DIR__); }                       // public_html/kits
function data_dir(): string { return dirname(__DIR__, 3) . '/jdp-board-data/_pull'; }

function rate_ok(): bool {
    $d = data_dir();
    if (!is_dir($d) && !@mkdir($d, 0775, true)) return true;
    $f = $d . '/' . substr(sha1((string)($_SERVER['REMOTE_ADDR'] ?? '0')), 0, 24) . '.json';
    $now = time(); $hits = [];
    $fh = @fopen($f, 'c+');
    if (!$fh) return true;
    flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh);
    $dec = $raw ? json_decode($raw, true) : null;
    if (is_array($dec)) $hits = array_values(array_filter($dec, fn($t) => is_int($t) && $t > $now - 3600));
    $ok = count($hits) < CALLS_PER_HR;
    if ($ok) $hits[] = $now;
    ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($hits));
    flock($fh, LOCK_UN); fclose($fh);
    return $ok;
}

function http_get(string $url, int $timeout = 30): array {
    if (function_exists('curl_init')) {
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_USERAGENT => 'jdp-kit-pull/1.0',
            CURLOPT_HTTPHEADER => ['Accept: application/vnd.github+json']]);
        $body = curl_exec($c);
        $code = (int)curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        $err = curl_error($c);
        curl_close($c);
        return [$code, $body === false ? '' : (string)$body, $err];
    }
    $ctx = stream_context_create(['http' => ['timeout' => $timeout, 'ignore_errors' => true,
        'header' => "User-Agent: jdp-kit-pull/1.0\r\nAccept: application/vnd.github+json\r\n"]]);
    $body = @file_get_contents($url, false, $ctx);
    $code = 0;
    if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) $code = (int)$m[1];
    return [$code, $body === false ? '' : (string)$body, $body === false ? 'fopen failed' : ''];
}

function blob_sha(string $bytes): string { return sha1('blob ' . strlen($bytes) . "\0" . $bytes); }

/* the commit main points at, from git's own endpoint: not counted against GitHub's API limit */
function head_sha(): string {
    [$c, $b] = http_get('https://github.com/' . OWNER . '/' . REPO . '.git/info/refs?service=git-upload-pack', 20);
    if ($c === 200 && preg_match('#([0-9a-f]{40}) refs/heads/main\b#', $b, $m)) return $m[1];
    throw new RuntimeException("head lookup HTTP $c");
}

function slug_ok(string $s): bool { return (bool)preg_match('/^[a-z0-9][a-z0-9-]{0,99}$/', $s); }

function path_ok(string $p): bool {
    if ($p === '' || strlen($p) > 200 || strpos($p, '..') !== false) return false;
    if (!preg_match('#^[A-Za-z0-9_][A-Za-z0-9._-]*(/[A-Za-z0-9_][A-Za-z0-9._-]*){0,2}$#', $p)) return false;
    $ext = strtolower(pathinfo($p, PATHINFO_EXTENSION));
    return in_array($ext, EXT_OK, true);
}

/* Walk kits/<slug> on GitHub (GET mode only). Returns [sha, files] or throws. */
function list_remote(string $slug): array {
    $sha = head_sha();
    $files = []; $queue = [''];
    while ($queue && count($files) <= MAX_FILES) {
        $rel = array_shift($queue);
        $url = 'https://api.github.com/repos/' . OWNER . '/' . REPO . '/contents/kits/' . $slug . ($rel !== '' ? '/' . $rel : '') . '?ref=' . $sha;
        [$c, $b] = http_get($url);
        if ($c === 404 && $rel === '') throw new RuntimeException('kit not in repo');
        $list = json_decode($b, true);
        if ($c !== 200 || !is_array($list)) throw new RuntimeException("listing HTTP $c");
        foreach ($list as $e) {
            $p = ($rel !== '' ? $rel . '/' : '') . $e['name'];
            if ($e['type'] === 'dir' && substr_count($p, '/') < 2) $queue[] = $p;
            elseif ($e['type'] === 'file') $files[] = ['p' => $p, 's' => $e['sha']];
        }
    }
    return [$sha, $files];
}

/* '' = written, 'same' = already there, anything else = why not */
function put_file(string $dest, string $repoPath, string $s, string $sha): string {
    if (is_file($dest)) {
        $cur = @file_get_contents($dest);
        if ($cur !== false && blob_sha($cur) === $s) return 'same';
    }
    $url = 'https://raw.githubusercontent.com/' . OWNER . '/' . REPO . '/' . $sha . '/' . implode('/', array_map('rawurlencode', explode('/', $repoPath)));
    $bytes = ''; $ok = false; $why = '';
    for ($i = 0; $i < 3 && !$ok; $i++) {
        [$c, $bytes, $err] = http_get($url, 60);
        if ($c === 200 && strlen($bytes) <= MAX_BYTES && blob_sha($bytes) === $s) $ok = true;
        else { $why = "HTTP $c" . ($err ? " $err" : '') . ($c === 200 ? ' blob mismatch' : ''); usleep(400000); }
    }
    if (!$ok) return $why;
    if (substr($dest, -4) === '.php') {                       // never put a broken script live, this one above all
        try { token_get_all($bytes, TOKEN_PARSE); } catch (Throwable $e) { return 'php syntax: ' . $e->getMessage(); }
    }
    $dir = dirname($dest);
    if (!is_dir($dir) && !@mkdir($dir, 0755, true)) return 'mkdir failed';
    $tmp = $dir . '/.pull-' . bin2hex(random_bytes(4));
    if (@file_put_contents($tmp, $bytes) === false || !@rename($tmp, $dest)) { @unlink($tmp); return 'write failed'; }
    @chmod($dest, 0644);
    return '';
}

/* ---------------- only what changed ---------------- */
function repo_path_ok(string $f): bool {
    if (strpos($f, 'kits/') !== 0) return false;
    $p = substr($f, 5);
    if (strpos($p, '/') === false) return false;
    if (preg_match('#^_api/[a-z0-9_]+\.php$#', $p)) return true;
    return (bool)preg_match('#^(_[a-z]+|[a-z0-9][a-z0-9-]{0,99})/#', $p) && path_ok(substr($p, strpos($p, '/') + 1));
}
function api(string $path): array {
    [$c, $b] = http_get('https://api.github.com/repos/' . OWNER . '/' . REPO . $path, 40);
    $j = json_decode($b, true);
    if ($c !== 200 || !is_array($j)) throw new RuntimeException("GitHub HTTP $c");
    return $j;
}
function note_files(array &$st, array $files): void {
    foreach ($files as $f) {
        $n = (string)($f['filename'] ?? '');
        if (!repo_path_ok($n)) continue;
        if (($f['status'] ?? '') === 'removed') { unset($st['todo'][$n]); continue; }        // never deletes, same as before
        $st['todo'][$n] = [(string)$f['sha'], 0];
    }
}
function save_state(string $f, array $st): void { $t = $f . '.tmp'; if (@file_put_contents($t, json_encode($st, JSON_UNESCAPED_SLASHES)) !== false) @rename($t, $f); }
function sync_changed(): array {
    $dir = data_dir(); if (!is_dir($dir) && !@mkdir($dir, 0775, true)) throw new RuntimeException('no data dir');
    $lk = @fopen($dir . '/_changed.lock', 'c'); if (!$lk || !flock($lk, LOCK_EX | LOCK_NB)) return ['ok' => true, 'busy' => true];
    $sf = $dir . '/_changed.json'; $st = json_decode((string)@file_get_contents($sf), true);
    if (!is_array($st) || !preg_match('/^[0-9a-f]{40}$/', (string)($st['head'] ?? ''))) $st = ['head' => BASE, 'todo' => []];
    $t0 = time(); $head = head_sha(); $err = '';
    if ($head !== $st['head']) {
        try {
            $j = api('/compare/' . $st['head'] . '...' . $head);
            if (count($j['files'] ?? []) < 300) { note_files($st, $j['files'] ?? []); $st['head'] = $head; }
            else {                                             // a fleet-wide change: GitHub lists 300 files at most, so go commit by commit
                $calls = 1;
                foreach ($j['commits'] as $c) {
                    for ($pg = 1; ; $pg++) {
                        if (++$calls > RUN_API) break 2;
                        $k = api('/commits/' . $c['sha'] . '?per_page=100&page=' . $pg); $fs = $k['files'] ?? []; note_files($st, $fs);
                        if (count($fs) < 100) break;
                    }
                    $st['head'] = $c['sha'];
                }
            }
        } catch (Throwable $e) { $err = $e->getMessage(); }
        save_state($sf, $st);
    }
    $wrote = []; $same = 0; $failed = []; $n = 0;
    $todo = $st['todo']; uksort($todo, fn($a, $b) => [(int)(substr($a, -11) === '/index.html'), $a] <=> [(int)(substr($b, -11) === '/index.html'), $b]);   // pages after their images
    foreach ($todo as $f => [$s, $tries]) {
        if ($n++ >= RUN_FILES || time() - $t0 > RUN_SECS) break;
        $why = put_file(kits_dir() . '/' . substr($f, 5), $f, $s, $head);
        if ($why === '' || $why === 'same') { unset($st['todo'][$f]); if ($why === '') $wrote[] = substr($f, 5); else $same++; }
        else { $failed[] = [$f, $why]; if ($tries >= 8) unset($st['todo'][$f]); else $st['todo'][$f][1] = $tries + 1; }
        if ($n % 25 === 0) save_state($sf, $st);
    }
    $st['t'] = time(); $st['last'] = ['wrote' => count($wrote), 'failed' => array_slice($failed, 0, 20), 'err' => $err, 'secs' => time() - $t0];
    if ($wrote) $st['wrote_t'] = time();
    save_state($sf, $st); flock($lk, LOCK_UN);
    return ['ok' => !$failed && $err === '', 'head' => $head, 'at' => $st['head'], 'written' => $wrote, 'same' => $same, 'failed' => $failed, 'waiting' => count($st['todo']), 'err' => $err];
}

function sync_files(string $slug, string $sha, array $files): array {
    $root = kits_dir() . '/' . $slug;
    $written = []; $same = 0; $failed = [];
    // index.html last so a half-published kit never renders against missing images
    usort($files, fn($a, $b) => ((string)$a['p'] === 'index.html') <=> ((string)$b['p'] === 'index.html'));
    foreach ($files as $f) {
        $p = (string)($f['p'] ?? ''); $s = strtolower((string)($f['s'] ?? ''));
        if (!path_ok($p) || !preg_match('/^[0-9a-f]{40}$/', $s)) { $failed[] = [$p, 'rejected path/sha']; continue; }
        $why = put_file($root . '/' . $p, 'kits/' . $slug . '/' . $p, $s, $sha);
        if ($why === 'same') { $same++; continue; }
        if ($why !== '') { $failed[] = [$p, $why]; continue; }
        $written[] = $p;
    }
    return [$written, $same, $failed];
}

/* ---------------- dispatch ---------------- */

if (PHP_SAPI === 'cli' && !getenv('JDP_PULL_HTTP')) {
    try { $r = sync_changed(); if (!empty($r['written']) || empty($r['ok'])) out(200, $r); exit; }      // says nothing when nothing changed
    catch (Throwable $e) { out(502, ['ok' => false, 'error' => $e->getMessage()]); }
}
if (isset($_GET['status'])) {
    $st = json_decode((string)@file_get_contents(data_dir() . '/_changed.json'), true) ?: [];
    out(200, ['ok' => true, 'at' => $st['head'] ?? null, 'waiting' => count($st['todo'] ?? []), 'checked' => isset($st['t']) ? gmdate('c', $st['t']) : null,
        'copied' => isset($st['wrote_t']) ? gmdate('c', $st['wrote_t']) : null, 'last' => $st['last'] ?? null]);
}
if (isset($_GET['probe'])) {
    [$c, $b, $err] = http_get('https://raw.githubusercontent.com/' . OWNER . '/' . REPO . '/main/README.md', 15);
    out(200, ['ok' => true, 'php' => PHP_VERSION, 'curl' => function_exists('curl_init'),
        'url_fopen' => (bool)ini_get('allow_url_fopen'), 'raw_github' => $c, 'raw_err' => $err,
        'kits_writable' => is_writable(kits_dir()), 'build' => 'pull-r2']);
}

if (!rate_ok()) out(429, ['ok' => false, 'error' => 'rate limit']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
try {
    if ($method !== 'POST' && isset($_GET['changed'])) { $r = sync_changed(); out(!empty($r['ok']) ? 200 : 207, $r); }
    if ($method === 'POST') {
        $raw = file_get_contents('php://input', false, null, 0, 262144);
        $in = json_decode((string)$raw, true);
        if (!is_array($in)) out(400, ['ok' => false, 'error' => 'bad json']);
        $slug = strtolower((string)($in['slug'] ?? ''));
        $sha  = strtolower((string)($in['sha'] ?? ''));
        $files = is_array($in['files'] ?? null) ? $in['files'] : [];
        if (!slug_ok($slug)) out(400, ['ok' => false, 'error' => 'bad slug']);
        if (!preg_match('/^[0-9a-f]{40}$/', $sha)) out(400, ['ok' => false, 'error' => 'bad sha']);
        if (!$files || count($files) > MAX_FILES) out(400, ['ok' => false, 'error' => 'bad file list']);
    } else {
        $slug = strtolower((string)($_GET['slug'] ?? ''));
        if (!slug_ok($slug)) out(400, ['ok' => false, 'error' => 'bad slug']);
        [$sha, $files] = list_remote($slug);
    }
    if ($method === 'POST') $sha = head_sha();                 // whatever commit the caller named, only main is ever published
    [$written, $same, $failed] = sync_files($slug, $sha, $files);
    $live = is_file(kits_dir() . '/' . $slug . '/index.html');
    out($failed ? 207 : 200, ['ok' => !$failed && $live, 'slug' => $slug, 'sha' => $sha,
        'written' => $written, 'same' => $same, 'failed' => $failed, 'index' => $live]);
} catch (Throwable $e) {
    out(502, ['ok' => false, 'error' => $e->getMessage()]);
}
