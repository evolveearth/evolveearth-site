<?php
/* The PHP side of the Soul Address: reads the URL, picks the readings, orders the feed.
   Mirrors address.js line for line; tests/parity.mjs checks that both give the same answers.
   On a PHP host, index.php uses this to answer /04/35825 directly. On GitHub Pages, build.php uses it to write the pages. */
final class SoulMap {
  const ELEMENTS = ['earth','water','fire','wind','space'];
  const CENTERS = ['00','01','02','03','04','05','06','07','08'];
  const WHOLE = ['01','02','03','04','05','06','07'];
  const HOME = 5; const LOW_MAX = 3; const MUCH_MIN = 7; const TOP = 9;
  const WORDS = ['asleep','faint','dull','low','warming','balanced','bright','excited','tripping','blinded'];
  public array $cfg; public array $readings = []; public array $items = []; public array $game;

  function __construct(string $src) {
    $this->cfg = require "$src/config.php";
    foreach (self::rows("$src/readings.txt", 5) as $r) $this->readings[$r[0]] = ['hear'=>$r[1],'t'=>$r[2],'x'=>$r[3],'step'=>$r[4]];
    $el = ['E'=>'earth','W'=>'water','F'=>'fire','A'=>'wind','S'=>'space'];
    $list = fn($s) => $s === '-' ? [] : array_map(fn($k) => $el[trim($k)], explode(',', $s));
    foreach (self::rows("$src/items.txt", 9) as $r)
      $this->items[] = ['id'=>$r[0],'kind'=>$r[1],'c'=>array_map('trim', explode(',', $r[2])),'up'=>$list($r[3]),'down'=>$list($r[4]),'when'=>$r[5]==='-'?null:$r[5],'t'=>$r[6],'x'=>$r[7],'go'=>$r[8]==='-'?null:$r[8]];
    $this->game = json_decode(file_get_contents("$src/from-game.json"), true);
  }
  private static function rows(string $f, int $n): array {
    $out = [];
    foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $i => $l) {
      if ($l[0] === '#') continue; $r = explode(' | ', $l);
      if (count($r) !== $n) throw new RuntimeException("$f line ".($i+1)." needs $n parts"); $out[] = $r;
    } return $out;
  }

  static function zone(int $d): string { return $d <= self::LOW_MAX ? 'low' : ($d >= self::MUCH_MIN ? 'much' : 'even'); }
  static function pull(int $d): int { return $d >= self::MUCH_MIN ? intdiv(($d - self::HOME) * 20 + 2, self::TOP - self::HOME) : ($d <= self::LOW_MAX ? (self::HOME - $d) * 4 : 0); }

  static function parse(string $center, string $tail): ?array {
    if (!in_array($center, self::CENTERS, true)) return null;
    $t = trim($tail, '/'); if ($t === '') return null;
    if (!preg_match('~^([0-9]+)(?:-([0-9]+))?(?:/([0-9]))?$~D', $t, $m)) return ['bad'=>true];
    $a = $m[1]; $b = $m[2] ?? ''; $f = $m[3] ?? ''; $n = count(self::ELEMENTS); $len = strlen($a);
    $kind = $len === $n ? 'elements' : ($center === '08' && $len === count(self::WHOLE) ? 'centers' : ($len === 1 && $center !== '08' && $b === '' && $f === '' ? 'one' : null));
    if (!$kind || ($b !== '' && strlen($b) !== $len)) return ['bad'=>true];
    $focus = $f === '' ? 0 : (int)$f;
    if ($f !== '' && ($kind !== 'elements' || $focus < 1 || $focus > $n)) return ['bad'=>true];
    return ['center'=>$center,'kind'=>$kind,'code'=>$b !== '' ? $b : $a,'then'=>$b !== '' ? $a : null,'focus'=>$focus];
  }
  static function loudest(string $code): array {
    $l = []; foreach (str_split($code) as $i => $d) $l[] = ['i'=>$i,'d'=>(int)$d,'pull'=>self::pull((int)$d),'zone'=>self::zone((int)$d)];
    usort($l, fn($a, $b) => $b['pull'] <=> $a['pull'] ?: (int)($b['d'] > self::HOME) <=> (int)($a['d'] > self::HOME) ?: $a['i'] <=> $b['i']);
    return $l;
  }
  static function hash(string $s): int { $h = 0; for ($i = 0; $i < strlen($s); $i++) $h = ($h * 31 + ord($s[$i])) % 1000003; return $h; }

  function rank(string $center, string $code, array $opt = []): array {
    $links = $this->cfg['centers'][$center]['links']; $ds = array_map('intval', str_split($code)); $out = [];
    foreach ($this->items as $order => $it) {
      $here = in_array($center, $it['c'], true); $near = (bool)array_intersect($it['c'], $links); $any = in_array('*', $it['c'], true);
      if (!$here && !$near && !$any) continue;
      $s = $here ? 60 : ($near ? 20 : 25); $best = 0; $why = null;
      foreach (self::ELEMENTS as $i => $e) {
        if (!empty($opt['focus']) && $opt['focus'] !== $i + 1) continue;
        $p = self::pull($ds[$i]); if (!$p) continue; $much = $ds[$i] >= self::MUCH_MIN;
        $lifts = in_array($e, $it['up'], true); $settles = in_array($e, $it['down'], true);
        $v = $much ? ($settles ? 4*$p : ($lifts ? -4*$p : 0)) : ($lifts ? 4*$p : ($settles ? -3*$p : 0));
        $s += $v; if ($v > $best) { $best = $v; $why = ['act'=>$much ? 'settles' : 'lifts','el'=>$e]; }
      }
      if (!empty($opt['seed'])) $s += self::hash($opt['seed'].$it['id']) % 13;
      $out[] = ['item'=>$it,'score'=>$s,'why'=>$why,'order'=>$order];
    }
    usort($out, fn($a, $b) => $b['score'] <=> $a['score'] ?: $a['order'] <=> $b['order']);
    return $out;
  }

  function title(string $center, string $code): string {
    $l = self::loudest($code)[0]; $w = 'your '.$this->cfg['centers'][$center]['word'];
    if (!$l['pull']) return ucfirst($w).' is in balance';
    return $this->cfg['elements'][self::ELEMENTS[$l['i']]]['name'].' is '.self::WORDS[$l['d']].' in '.$w;
  }
  /* what the browser needs, as plain data */
  function export(): array {
    $c = $this->cfg; $out = ['game'=>$c['game'],'home'=>$c['home'],'elements'=>$c['elements'],'kinds'=>$c['kinds'],'copy'=>$c['copy'],'readings'=>$this->readings,'items'=>$this->items,'why'=>$this->game['why'],'centers'=>[]];
    foreach ($c['centers'] as $id => $x) $out['centers'][$id] = $x + ['houses'=>$this->houses($id),'chapter'=>$this->game['chapters'][(int)$id]['name'],'gifts'=>$this->gifts($id)];
    return $out;
  }
  function houses(string $id): array { return array_map(fn($k) => $this->game['houses'][$k*9 + (int)$id], [0,1,2]); }
  function gifts(string $id): array { return $id === '08' ? [] : array_map(fn($g) => $g['name'], array_slice($this->game['gifts'], (int)$id * 8, 8)); }
}
