<?php
/* For a host that runs PHP (evolveearth.com). .htaccess sends /00 to /08 and everything after them here,
   so /04/35825 is read by the server and answered as its own page: its title, its first reading and its feed. */
require __DIR__.'/lib/SoulMap.php'; require __DIR__.'/lib/page.php';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (!preg_match('~^(.*/)(0[0-8])(?:/(.*))?$~D', $path, $x)) { http_response_code(404); header('content-type: text/plain'); exit("Not found\n"); }
$m = new SoulMap(__DIR__.'/src'); $a = SoulMap::parse($x[2], $x[3] ?? '');
if (!empty($a['bad'])) { header('location: '.$x[1].$x[2].'/', true, 302); exit; }
header('content-type: text/html; charset=utf-8'); header('referrer-policy: no-referrer'); header('cache-control: public, max-age=300');
if ($a) header('x-robots-tag: noindex');
$v = substr(hash_file('sha256', __DIR__.'/data.js').hash_file('sha256', __DIR__.'/app.js'), 0, 10);
echo page($m, $x[2], $a, $x[1], $v, 'https://evolveearth.com/');
