<?php
/* php soul-map/build.php [site address] [output folder]
   Writes 00/ to 08/, soul-map/data.js and 404.html from one template and the files in src/. No other page is touched. */
require __DIR__.'/lib/SoulMap.php'; require __DIR__.'/lib/page.php';
$site = $argv[1] ?? 'https://evolveearth.github.io/evolveearth-site/'; $root = $argv[2] ?? dirname(__DIR__);
$m = new SoulMap(__DIR__.'/src');
$data = 'window.SOUL_MAP='.json_encode($m->export(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR).";\n";
@mkdir("$root/soul-map", 0755, true); file_put_contents("$root/soul-map/data.js", $data);
$v = substr(hash('sha256', $data.file_get_contents(__DIR__.'/address.js').file_get_contents(__DIR__.'/app.js').file_get_contents(__DIR__.'/soul-map.css')), 0, 10);
foreach (SoulMap::CENTERS as $id) { @mkdir("$root/$id", 0755, true); file_put_contents("$root/$id/index.html", page($m, $id, null, '../', $v, $site)); }
/* GitHub Pages can't answer /04/35825 itself, so a missing page with that shape hops to /04/?35825, and the page puts the address back. */
file_put_contents("$root/404.html", <<<'H'
<!DOCTYPE html>
<html lang="en" data-chakra="heart" data-strength="bright">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<title>Evolve Earth</title>
<script>(function(){var m=/^(.*\/)(0[0-8])\/([0-9][0-9\/-]{0,18})$/.exec(location.pathname);if(m)location.replace(m[1]+m[2]+"/?"+m[3].replace(/\/+$/,""))})()</script>
<link rel="stylesheet" href="https://css.evolveearth.com/chakras.css">
</head>
<body><main style="min-height:100dvh;display:grid;place-content:center;text-align:center;gap:12px;padding:20px"><h1>This page isn't here</h1><p>The nine worlds are, though.</p><p><a id="go" href="/08/">Evolve Earth 0 to 8</a></p></main>
<script>var p=/^\/[^\/]+-site\//.exec(location.pathname);if(p)document.getElementById("go").href=p[0]+"08/"</script></body>
</html>

H);
echo "built 9 pages, version $v, ".strlen($data)." bytes of data\n";
