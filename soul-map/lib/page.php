<?php
/* One template for every address. $m = SoulMap, $id = center, $a = parsed address or null, $base = path back to the site root. */
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
function page(SoulMap $m, string $id, ?array $a, string $base, string $v, string $site): string {
  $cfg = $m->cfg; $c = $cfg['centers'][$id]; $num = (int)$id;
  $code = $a && ($a['kind'] ?? '') === 'elements' ? $a['code'] : null;
  $title = $code ? $m->title($id, $code).' · Evolve Earth '.$num : 'Evolve Earth '.$num.' · '.$c['name'];
  $desc = $code ? $m->readings["$id.".SoulMap::ELEMENTS[SoulMap::loudest($code)[0]['i']].'.'.SoulMap::loudest($code)[0]['zone']]['hear'] : $c['line'].' '.$c['ask'];
  ob_start(); ?>
<!DOCTYPE html>
<html lang="en" data-chakra="<?=h($c['chakra'])?>" data-strength="bright">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?=h($title)?></title>
<meta name="description" content="<?=h($desc)?>">
<meta name="referrer" content="no-referrer">
<link rel="canonical" href="<?=h($site.$id)?>/">
<meta property="og:title" content="<?=h($title)?>"><meta property="og:description" content="<?=h($desc)?>"><meta property="og:type" content="website">
<script>document.documentElement.classList.add("js");["pageswap","pagereveal"].forEach(function(n){addEventListener(n,function(e){var v=e.viewTransition;if(v)["ready","finished"].forEach(function(k){v[k].catch(function(){})})})})</script>
<link rel="stylesheet" href="https://css.evolveearth.com/chakras.css">
<link rel="stylesheet" href="<?=h($base)?>soul-map/soul-map.css?v=<?=h($v)?>">
</head>
<body data-center="<?=h($id)?>" data-base="<?=h($base)?>">
<header class="sm-hd">
  <a class="sm-brand ee-uh-brand" href="<?=h($base.$cfg['home'][$site === 'https://evolveearth.com/' ? 'domain' : 'pages'])?>">Evolve Earth<b><?=h($id)?></b></a>
  <nav><a class="sm-l" href="<?=h($base)?>08/">0 to 8</a><a class="sm-l" href="<?=h($base.$cfg['game'])?>">Play</a><button type="button" class="sm-l" id="b-path">My path</button></nav>
</header>
<main class="sm" id="stage">
  <article class="sm-all">
    <h1><?=h($c['name'])?></h1>
    <p><?=h($c['line'])?></p>
    <p><?=h($c['ask'])?> Give each element a number from 0 to 9. Low is dull, 5 is balanced, high is too much.</p>
<?php foreach (SoulMap::ELEMENTS as $e): $n = $cfg['elements'][$e]['name']; ?>
    <h2><?=h($n)?> in your <?=h($c['word'])?></h2>
<?php foreach (['low'=>'dull','even'=>'balanced','much'=>'too much'] as $z => $w): $r = $m->readings["$id.$e.$z"]; ?>
    <h3>When it's <?=h($w)?>: <?=h($r['t'])?></h3>
    <p><?=h($r['hear'])?> <?=h($r['x'])?> <?=h($r['step'])?></p>
<?php endforeach; endforeach; ?>
    <h2>Also at home here</h2>
    <p>Three star houses: <?=h(implode(', ', $m->houses($id)))?>. One life chapter: <?=h($m->game['chapters'][$num]['name'])?>.<?php if ($g = $m->gifts($id)): ?> Eight gifts: <?=h(implode(', ', $g))?>.<?php endif ?></p>
    <h2>The other worlds</h2>
    <p><?php foreach ($cfg['centers'] as $k => $o) if ($k !== $id) echo '<a href="'.h("$base$k/").'">'.h("$k {$o['name']}").'</a> '; ?></p>
    <p><?=h($cfg['copy']['care'])?></p>
  </article>
</main>
<footer class="sm-ft">
  <span class="legal"><?=h($cfg['copy']['legal'])?></span>
  <nav><button type="button" class="sm-l" id="b-blog">Blog</button><button type="button" class="sm-l" id="b-care">Not medical care</button><a class="sm-l" href="<?=h($base)?><?=$site === 'https://evolveearth.com/' ? 'privacy/' : 'privacy.html'?>">Privacy</a></nav>
</footer>
<script src="<?=h($base)?>soul-map/address.js?v=<?=h($v)?>"></script>
<script src="<?=h($base)?>soul-map/data.js?v=<?=h($v)?>"></script>
<script src="<?=h($base)?>soul-map/app.js?v=<?=h($v)?>"></script>
</body>
</html>
<?php return ob_get_clean(); }
