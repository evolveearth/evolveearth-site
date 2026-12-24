/* Soul Address: the one place that knows how a Soul Signature becomes an address, a feed and a sound.
   Used by the pages 00 to 08, and by the Soul Signature game. No page code in here, only rules.

     evolveearth.com/04/35825          center 04, one digit per element (earth, water, fire, wind, space)
     evolveearth.com/04/35825/3        the same heart, zoomed into its third element
     evolveearth.com/04/35825-45655    then and now (a growth card)
     evolveearth.com/04/7              the heart as one digit, before its elements are heard
     evolveearth.com/08/3555579        the whole person, one digit per center, 01 to 07

   Every digit runs 0 to 9. 5 is balanced, low is dull, high is too much.
   To change the order of the elements, how many there are, or the scale, edit RULES. Nothing else counts digits.
   lib/SoulMap.php mirrors this file for a PHP host; tests/parity.mjs proves the two agree. */
(function(root){
  "use strict";
  const RULES = {
    elements: ["earth","water","fire","wind","space"],
    centers: ["00","01","02","03","04","05","06","07","08"],
    keys: {"00":"threshold","01":"root","02":"sacral","03":"solar","04":"heart","05":"throat","06":"thirdeye","07":"crown","08":"full"},
    whole: ["01","02","03","04","05","06","07"],
    home: 5, lowMax: 3, muchMin: 7, top: 9,
    words: ["asleep","faint","dull","low","warming","balanced","bright","excited","tripping","blinded"]
  };
  const N = RULES.elements.length, W = RULES.whole.length;

  const zone = d => d <= RULES.lowMax ? "low" : d >= RULES.muchMin ? "much" : "even";
  /* how far from home, 0 to 20, whole numbers so PHP and JavaScript always agree */
  const pull = d => d >= RULES.muchMin ? Math.round((d - RULES.home) * 20 / (RULES.top - RULES.home)) : d <= RULES.lowMax ? (RULES.home - d) * 4 : 0;
  const digits = code => String(code).split("").map(Number);
  const isCode = (s, n) => typeof s === "string" && s.length === n && /^[0-9]+$/.test(s);
  const balanced = () => String(RULES.home).repeat(N);

  /* Read the part after the center. Returns null when there is nothing to read, {bad:true} when it isn't an address. */
  function parse(center, tail){
    if(!RULES.centers.includes(center)) return null;
    const t = String(tail || "").replace(/^\/+|\/+$/g, "");
    if(!t) return null;
    const m = /^([0-9]+)(?:-([0-9]+))?(?:\/([0-9]))?$/.exec(t);
    if(!m) return {bad:true};
    const [, a, b, f] = m, len = a.length;
    const kind = len === N ? "elements" : (center === "08" && len === W) ? "centers" : (len === 1 && center !== "08" && !b && !f) ? "one" : null;
    if(!kind || (b && b.length !== len)) return {bad:true};
    const focus = f ? Number(f) : 0;
    if(f && (kind !== "elements" || focus < 1 || focus > N)) return {bad:true};
    return {center, kind, code: b || a, then: b ? a : null, focus};
  }
  function tail(o){ return (o.then ? o.then + "-" : "") + o.code + (o.focus ? "/" + o.focus : ""); }

  /* Elements in order of how loudly they ask. Ties go to too much first, then the fixed order. */
  function loudest(code){
    return digits(code).map((d, i) => ({i, d, pull:pull(d), zone:zone(d)})).sort((a, b) => b.pull - a.pull || (b.d > RULES.home ? 1 : 0) - (a.d > RULES.home ? 1 : 0) || a.i - b.i);
  }
  /* A center's own digit is the digit of its loudest element. All near home: the middle one of the even digits. */
  function centerDigit(code){
    const l = loudest(code)[0];
    if(l.pull) return l.d;
    const s = digits(code).reduce((a, b) => a + b, 0);
    return Math.max(RULES.lowMax + 1, Math.min(RULES.muchMin - 1, Math.floor((2 * s + N) / (2 * N))));
  }
  function wholeCode(codes){ return RULES.whole.every(c => isCode((codes || {})[c], N)) ? RULES.whole.map(c => centerDigit(codes[c])).join("") : null; }

  /* ---- feed ----
     items: {id, c:["04"], up:["earth"], down:["fire"], when}.  up = lifts that element, down = settles it.
     opt: {links:["03"], seed, done:{id:1}, clock:{el, part}}. Returns items with score and the reason they are here. */
  function hash(s){ let h = 0; for(let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003; return h; }
  function rank(items, center, code, opt){
    opt = opt || {};
    const ds = digits(code), links = opt.links || [], out = [];
    items.forEach((it, order) => {
      if(opt.done && opt.done[it.id]) return;
      const here = it.c.includes(center), near = it.c.some(c => links.includes(c)), any = it.c.includes("*");
      if(!here && !near && !any) return;
      let s = here ? 60 : near ? 20 : 25, best = 0, why = null;
      RULES.elements.forEach((e, i) => {
        if(opt.focus && opt.focus !== i + 1) return;
        const p = pull(ds[i]), much = ds[i] >= RULES.muchMin; if(!p) return;
        const lifts = it.up.includes(e), settles = it.down.includes(e);
        const v = much ? (settles ? 4 * p : lifts ? -4 * p : 0) : (lifts ? 4 * p : settles ? -3 * p : 0);
        s += v; if(v > best){ best = v; why = {act: much ? "settles" : "lifts", el: e}; }
      });
      if(opt.clock){ if(it.when && it.when === opt.clock.part) s += 12; else if(it.when) s -= 12; }
      if(opt.seed) s += hash(opt.seed + it.id) % 13;
      out.push({item: it, score: s, why: why || (here ? {act:"here"} : near ? {act:"near", c: it.c.find(c => links.includes(c))} : {act:"any"}), order});
    });
    return out.sort((a, b) => b.score - a.score || a.order - b.order);
  }

  /* ---- sound ----
     One voice per digit, only ever played after a tap. Dull yawns and slides down, balanced opens into a clear "ah",
     too much comes out quick and choppy. Five 5s make one clean chord. No claim is made that a pitch heals anything. */
  const HOME_NOTE = {"00":130.81,"01":146.83,"02":164.81,"03":174.61,"04":196,"05":220,"06":246.94,"07":261.63,"08":130.81};
  const STEP = [1, 9/8, 5/4, 3/2, 5/3];               /* earth to space above the center's note */
  function voices(kind, center, code){
    return digits(code).map((d, i) => {
      const f = kind === "centers" ? HOME_NOTE[RULES.whole[i]] : HOME_NOTE[center] * STEP[i % STEP.length];
      const z = zone(d), far = Math.abs(d - RULES.home);
      return z === "low" ? {i, d, kind:"yawn", from:f * (1 + .02 * far), to:f * (1 - .05 * far), length:1.3 + .15 * far, gain:.5 - .06 * far, pulses:1}
           : z === "much" ? {i, d, kind:"quick", from:f * (1 + .012 * far), to:f * (1 + .012 * far), length:1.1, gain:.5, pulses:2 + 2 * (far - 1)}
           : {i, d, kind:"ah", from:f, to:f, length:1.4, gain:.5, pulses:1};
    });
  }
  let ac = null;
  function play(vs, done){
    const AC = root.AudioContext || root.webkitAudioContext; if(!AC) return 0;
    ac = ac || new AC(); if(ac.resume) ac.resume();
    const out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination);
    const one = (v, t0, len, vol) => {
      const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter();
      o.type = v.kind === "ah" ? "sawtooth" : "triangle"; lp.type = "lowpass"; lp.frequency.value = v.kind === "yawn" ? 620 : 2400;
      f1.type = f2.type = "peaking"; f1.frequency.value = 750; f2.frequency.value = 1150; f1.Q.value = f2.Q.value = 2; f1.gain.value = f2.gain.value = v.kind === "ah" ? 9 : 0;
      o.frequency.setValueAtTime(v.from, t0); o.frequency.linearRampToValueAtTime(v.to, t0 + len);
      g.gain.setValueAtTime(0.0001, t0);
      const n = v.pulses, slot = len / n;
      for(let k = 0; k < n; k++){ const a = t0 + k * slot; g.gain.linearRampToValueAtTime(vol, a + slot * (n > 1 ? .15 : .25)); g.gain.linearRampToValueAtTime(0.0001, a + slot * (n > 1 ? .7 : .98)); }
      o.connect(lp); lp.connect(f1); f1.connect(f2); f2.connect(g); g.connect(out); o.start(t0); o.stop(t0 + len + .05);
    };
    let t = ac.currentTime + .06; const gap = vs.length > 5 ? .42 : .5;
    vs.forEach(v => { one(v, t, Math.min(v.length, .95), v.gain * .32); t += gap; });
    t += .25; vs.forEach(v => one(v, t, v.length + .9, v.gain * .16));
    const total = (t - ac.currentTime + 2.6) * 1000;
    if(done) setTimeout(done, total);
    return total;
  }

  /* ---- what stays on this device ----
     The ID is random, made here, never sent and never part of an address. */
  const K_ADDR = "ee_soul_address_v1", K_ID = "ee_soul_id_v1";
  const EXCLUDED = ["closingclaims.com","preprestore.com"];
  const allowed = () => !(root.location && EXCLUDED.some(d => root.location.hostname === d || root.location.hostname.endsWith("." + d)));
  const get = k => { try{ return JSON.parse(root.localStorage.getItem(k)); }catch(e){ return null; } };
  const put = (k, v) => { try{ root.localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } };
  function newId(){ const b = new Uint8Array(16); root.crypto.getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, "0")).join(""); }
  const me = {
    id(){ if(!allowed()) return null; let r = get(K_ID); if(!r || !r.id){ r = {v:1, id:newId(), made:new Date().toISOString().slice(0,10), done:{}}; put(K_ID, r); } return r; },
    saveId(r){ return put(K_ID, r); },
    codes(){ const r = get(K_ADDR); return r && r.codes ? r : {v:1, codes:{}, first:{}, whole:null}; },
    set(center, code){
      if(!allowed() || !RULES.centers.includes(center) || !isCode(code, N)) return null;
      const r = me.codes(); r.first = r.first || {};
      if(!r.first[center]) r.first[center] = {code, at:new Date().toISOString().slice(0,10)};
      r.codes[center] = code; r.whole = wholeCode(r.codes); put(K_ADDR, r); return r;
    },
    forget(){ try{ root.localStorage.removeItem(K_ADDR); root.localStorage.removeItem(K_ID); }catch(e){} },
    pack(){ return JSON.stringify({what:"My Evolve Earth path", id:me.id(), address:me.codes()}, null, 1); },
    unpack(text){
      let o; try{ o = JSON.parse(text); }catch(e){ return false; }
      if(!o || !o.id || !/^[0-9a-f]{32}$/.test(o.id.id) || !o.address || typeof o.address.codes !== "object") return false;
      const clean = {v:1, codes:{}, first:{}, whole:null};
      RULES.centers.forEach(c => { if(isCode(o.address.codes[c], N)) clean.codes[c] = o.address.codes[c]; const f = (o.address.first || {})[c]; if(f && isCode(f.code, N)) clean.first[c] = {code:f.code, at:String(f.at || "").slice(0,10)}; });
      clean.whole = wholeCode(clean.codes);
      const done = {}; Object.keys(o.id.done || {}).slice(0, 2000).forEach(k => { if(/^[a-z0-9.-]{1,40}$/.test(k)) done[k] = 1; });
      return put(K_ID, {v:1, id:o.id.id, made:String(o.id.made || "").slice(0,10), done}) && put(K_ADDR, clean);
    }
  };

  /* ---- from the game ----
     now = {root:{el:"fire", ch:3}, ...}: the element that is loudest in each center and how loudly, 1 to 3 (el null = clear).
     That element reads 6 + ch: excited, tripping, blinded. The elements that would balance it read dull by the same amount.
     space is a gentle guess until the game asks about it: full of wind means too much space, full of earth or water means too little. */
  const COUNTER = {earth:["fire","wind"], fire:["earth","water"], wind:["earth","water"], water:["earth","fire"]};
  function fromGame(now){
    const codes = {};
    RULES.centers.forEach(c => {
      const a = (now || {})[RULES.keys[c]]; if(!a) return;
      const d = {}; RULES.elements.forEach(e => d[e] = RULES.home);
      if(a.el && COUNTER[a.el]){
        const ch = Math.max(1, Math.min(3, Number(a.ch) || 1));
        d[a.el] = 6 + ch; COUNTER[a.el].forEach(e => d[e] = 4 - ch);
        if(ch > 1 && "space" in d) d.space = a.el === "wind" ? 5 + ch - 1 : a.el === "fire" ? 5 : 5 - ch + 1;
      }
      codes[c] = RULES.elements.map(e => d[e]).join("");
    });
    return codes;
  }

  root.SoulAddress = {RULES, N, W, zone, pull, digits, isCode, balanced, parse, tail, loudest, centerDigit, wholeCode, hash, rank, voices, play, me, fromGame, allowed};
})(typeof window !== "undefined" ? window : globalThis);
