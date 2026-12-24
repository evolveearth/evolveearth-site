<?php /* answers a list of cases from parity.mjs, using the PHP side */
require __DIR__.'/../lib/SoulMap.php'; $m = new SoulMap(__DIR__.'/../src'); $out = [];
foreach (json_decode(stream_get_contents(STDIN), true) as $q) {
  $o = ['parse'=>SoulMap::parse($q['c'], $q['tail'])];
  if (isset($q['code'])) { $o['loud'] = array_map(fn($l) => $l['i'].$l['zone'].$l['pull'], SoulMap::loudest($q['code'])); $o['title'] = $m->title($q['c'], $q['code']);
    $o['rank'] = array_map(fn($r) => $r['item']['id'].':'.$r['score'], $m->rank($q['c'], $q['code'], ['focus'=>$q['focus'],'seed'=>$q['seed']])); }
  $out[] = $o;
} echo json_encode($out);
