/* PHP and JavaScript must read every address the same way.  node soul-map/tests/parity.mjs */
import {execFileSync} from "node:child_process"; import {readFileSync} from "node:fs"; import {fileURLToPath} from "node:url"; import assert from "node:assert";
const dir = fileURLToPath(new URL(".", import.meta.url)); (0, eval)(readFileSync(dir + "../address.js", "utf8"));
globalThis.window = {}; (0, eval)(readFileSync(dir + "../data.js", "utf8")); const A = SoulAddress, D = window.SOUL_MAP || globalThis.SOUL_MAP;
const r = n => Math.floor(Math.random() * n), rc = n => Array.from({length:n}, () => r(10)).join(""), qs = [];
const odd = ["", "/", "7", "77", "35825/", "/35825/3", "35825/0", "35825/6", "35825-45655", "35825-4565", "3555579", "3555579-4555568", "3555579/2", "fire", "35825\n", "٣٥٨٢٥", "35825/3/4", "-35825", "35825-", "99999999", "<b>"];
for(const c of [...A.RULES.centers, "09", "4"]) for(const tail of odd) qs.push({c, tail});
for(let i = 0; i < 3000; i++){ const c = A.RULES.centers[r(9)], code = rc(5); qs.push({c, tail: code + (r(2) ? "-" + rc(5) : "") + (r(2) ? "/" + (1 + r(5)) : ""), code, focus: r(6), seed: "s" + r(1e6)}); }
const php = JSON.parse(execFileSync("php", [dir + "parity.php"], {input: JSON.stringify(qs), maxBuffer: 1e9})); let n = 0;
qs.forEach((q, i) => {
  assert.deepEqual(A.parse(q.c, q.tail), php[i].parse, JSON.stringify(q));
  if(q.code){ assert.deepEqual(A.loudest(q.code).map(l => l.i + l.zone + l.pull), php[i].loud); assert.deepEqual(A.rank(D.items, q.c, q.code, {links:D.centers[q.c].links, focus:q.focus || undefined, seed:q.seed}).map(x => x.item.id + ":" + x.score), php[i].rank); }
  n++;
});
/* every one of the 100,000 codes, on every center, finds all five readings and a feed */
let codes = 0; for(const c of A.RULES.centers) for(let k = 0; k < 1e5; k += c === "04" ? 1 : 7){ const code = String(k).padStart(5, "0"); A.digits(code).forEach((d, i) => assert(D.readings[c + "." + A.RULES.elements[i] + "." + A.zone(d)])); codes++; }
let min = 1e9; for(const c of A.RULES.centers) for(let k = 0; k < 2000; k++){ const code = rc(5); min = Math.min(min, A.rank(D.items, c, code, {links:D.centers[c].links}).filter(x => x.score > 0).length); }
console.log(`parity ok: ${n} addresses, ${codes} codes have all readings, smallest feed has ${min} extra cards`);
