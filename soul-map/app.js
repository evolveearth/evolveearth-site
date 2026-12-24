/* The pages 00 to 08. One screen, zoom in and out, no scrolling. All rules live in address.js, all words in data.js. */
(function(){
  "use strict";
  const A = SoulAddress, D = SOUL_MAP, E = A.RULES.elements, W = A.RULES.words, COPY = D.copy;
  const ID = document.body.dataset.center, BASE = document.body.dataset.base, C = D.centers[ID], stage = document.getElementById("stage");
  const ROOT = new URL(BASE, location.href.split(/[?#]/)[0].replace(/(\/0[0-8]\/).*$/, "$1")).href;
  const IX = document.body.dataset.index || "", at = p => /^https:/.test(p) ? p : BASE + p;   /* both only matter in a preview */
  const onDomain = /(^|\.)evolveearth\.com$/.test(location.hostname);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const phone = () => matchMedia("(max-width:640px)").matches, mid = () => matchMedia("(max-width:900px)").matches;
  const cvar = n => "var(--c" + Number(n) + ")";
  const me = A.me.id();                       /* random, stays on this device */
  let S = {code:null, own:true, focus:0, whole:null};

  /* ---------- zoom: a stack of layers, one in view ---------- */
  const stack = [];
  const outBtn = document.createElement("div"); outBtn.className = "out"; outBtn.innerHTML = `<button type="button" aria-label="${esc(COPY.out)}" title="${esc(COPY.out)}">&minus;</button>`; stage.appendChild(outBtn);
  outBtn.firstChild.onclick = () => zoomOut();
  function fit(el){
    const f = el.querySelector(".fit"); if(!f) return; f.style.transform = "none";
    const cs = getComputedStyle(el), H = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), h = f.scrollHeight;
    if(H <= 0) return;
    /* too tall: shrink to fit. Lots of room on a big screen: grow a little, so the page fills its world. */
    const k = h > H ? Math.max(.55, H / h) : innerWidth > 900 ? Math.min(1.32, H * .9 / h, (el.clientWidth - 40) / f.offsetWidth) : 1;
    if(k < 1 || k > 1.03) f.style.transform = "scale(" + k.toFixed(3) + ")";
  }
  function show(name, html, on){
    const el = document.createElement("section"); el.className = "lay front"; el.dataset.name = name; el.innerHTML = `<div class="fit">${html}</div>`;
    if(on) el.addEventListener("click", ev => { const b = ev.target.closest("[data-a],[data-f],[data-e],[data-c]"); if(b) on(b, el); });
    stack.forEach(l => { l.el.className = "lay behind"; l.el.inert = true; });
    stage.appendChild(el); stack.push({name, el}); el.getBoundingClientRect(); el.className = "lay"; fit(el); paint(); return el;
  }
  function redraw(name, html){ const l = stack.find(x => x.name === name); if(l){ l.el.firstChild.innerHTML = html; fit(l.el); } return l; }
  function drop(){ const l = stack.pop(); l.el.className = "lay front"; l.el.inert = true; setTimeout(() => l.el.remove(), 450); }
  function zoomOut(){
    if(closeSheet()) return;
    if(stack.length > 1){ drop(); const t = stack[stack.length - 1]; t.el.className = "lay"; t.el.inert = false; if(t.name === "dial") S.focus = 0; fit(t.el); paint(); address(); }
    else if(ID !== "08") go("08");
    else location.href = document.querySelector(".sm-brand").href;
  }
  function backTo(name){ while(stack.length > 1 && stack[stack.length - 1].name !== name) drop(); const t = stack[stack.length - 1]; t.el.className = "lay"; t.el.inert = false; fit(t.el); paint(); }
  function paint(){ outBtn.hidden = false; }
  const go = (c, tail) => { location.href = ROOT + c + "/" + IX + (tail ? "#" + tail : ""); };

  /* ---------- the address bar is the mirror ----------
     Your own numbers sit after a # so they never leave this device. A shared address is a plain path. */
  function address(){
    const t = S.code ? A.tail({code:S.code, focus:S.focus}) : S.whole || "";
    const url = S.own ? ROOT + ID + "/" + (t ? "#" + t : "") : ROOT + ID + "/" + t;
    try{ history.replaceState(null, "", url); }catch(e){}
  }
  const label = t => (onDomain ? '<small>evolveearth.com/</small>' : "") + esc(ID + "/" + t);

  /* ---------- the flower ---------- */
  function petal(d, n, i, color, big){
    const z = A.zone(d), L = 16 + d * 7.4, w = z === "low" ? 5 + d * 2.6 : z === "even" ? 19 : 21 - (d - 6) * 1.2, a = i * 360 / n;
    const path = (l, q) => `M0 0C${-q} ${-l * .35} ${-q} ${-l * .8} 0 ${-l}C${q} ${-l * .8} ${q} ${-l * .35} 0 0Z`;
    let s = `<g transform="rotate(${a})"${color ? ` style="--pc:${color}"` : ""}><g class="${z === "much" ? "fast" : ""}" style="--f:${d - 6}">`;
    if(z === "much" && big) for(let k = 1; k <= d - 6; k++) s += `<path class="echo" d="${path(L + 5 * k, w + 3.5 * k)}"/>`;
    return s + `<path class="p ${z}" d="${path(L, w)}"/></g></g>`;
  }
  function flower(code, o){
    o = o || {}; const ds = A.digits(code), n = ds.length, R = 16 + 5 * 7.4;
    const names = n === E.length ? E.map(e => D.elements[e].name) : A.RULES.whole;
    const said = n === E.length ? ds.map((d, i) => names[i] + " " + d + ", " + W[d]).join("; ") : ds.map((d, i) => D.centers[names[i]].name + " " + d).join("; ");
    let g = ""; for(let k = 0; k < 6; k++) g += `<circle class="geo" cx="${(R / 2 * Math.sin(k * Math.PI / 3)).toFixed(1)}" cy="${(R / 2 * Math.cos(k * Math.PI / 3)).toFixed(1)}" r="${R / 2}"/>`;
    const lab = o.labels ? names.map((t, i) => { const a = i * 2 * Math.PI / n; return `<text x="${(Math.sin(a) * 108).toFixed(1)}" y="${(-Math.cos(a) * 104).toFixed(1)}">${esc(t)}</text>`; }).join("") : "";
    return `<svg class="fl ${o.size || ""}" viewBox="${o.labels ? "-122 -118 244 236" : "-84 -84 168 168"}" role="img" aria-label="${esc(said)}">${o.size === "xs" ? "" : g}<circle class="home" r="${R}"/>${ds.map((d, i) => petal(d, n, i, n === E.length ? null : cvar(names[i]), o.size !== "xs")).join("")}<circle class="core" r="4"/>${lab}</svg>`;
  }

  /* ---------- words ---------- */
  const elName = i => D.elements[E[i]].name, pic = (i, d) => D.elements[E[i]].pictures[d];
  function headline(code){
    const l = A.loudest(code)[0], w = "your " + C.word;
    return l.pull ? `${elName(l.i)} is ${W[l.d]} in ${w}` : w[0].toUpperCase() + w.slice(1) + " is in balance";
  }
  const reading = (i, d) => D.readings[ID + "." + E[i] + "." + A.zone(d)];
  const KNAME = {root:"Root", sacral:"Sacral", solar:"Solar plexus", heart:"Heart", throat:"Throat", thirdeye:"Third eye", crown:"Crown"};
  function whyLine(r){
    if(r.why.act === "settles") return fill(COPY.why_settles, {el:D.elements[r.why.el].name.toLowerCase()});
    if(r.why.act === "lifts") return fill(COPY.why_lifts, {el:D.elements[r.why.el].name.toLowerCase()});
    if(r.why.act === "near"){ const o = D.centers[r.why.c]; return "From next door: " + o.name; }
    return r.why.act === "any" ? COPY.why_any : COPY.why_here;
  }
  function clock(){ const h = new Date().getHours(); return {part: h >= 4 && h < 12 ? "morning" : h >= 17 || h < 4 ? "evening" : null}; }

  /* ---------- the feed: one reading per element, woven with what helps ---------- */
  function feed(){
    const ls = A.loudest(S.code).filter(l => !S.focus || l.i === S.focus - 1);
    const reads = ls.map(l => { const r = reading(l.i, l.d); return {id:ID + "." + E[l.i] + "." + l.zone, kind:l.zone, t:r.t, x:r.x, step:r.step, hear:r.hear, el:l.i, d:l.d, y:elName(l.i) + " " + l.d + ", " + W[l.d]}; });
    const ranked = A.rank(D.items, ID, S.code, {links:C.links, seed:me && me.id, done:me && me.done, clock:clock(), focus:S.focus || undefined});
    const picks = [], count = {}; ranked.forEach(r => { const k = r.item.kind; if(picks.length < 9 && r.score > 0 && (count[k] || 0) < 2){ count[k] = (count[k] || 0) + 1; picks.push(Object.assign({}, r.item, {y:whyLine(r)})); } });
    const out = [], P = picks.slice();
    reads.forEach((r, i) => { if(!(me && me.done && me.done[r.id] && i)) out.push(r); out.push(...P.splice(0, i ? (i < 3 ? 2 : 1) : 2)); });
    return out.concat(P).filter(Boolean);
  }
  let cards = [], page = 0;
  const per = () => phone() ? (innerHeight >= 640 ? 2 : 1) : mid() ? 2 : 3;
  function feedHtml(){
    cards = feed(); const n = per(), pages = Math.ceil(cards.length / n); page = Math.max(0, Math.min(page, pages - 1));
    const l = A.loudest(S.code)[0], f = S.focus ? S.focus - 1 : l.i, d = A.digits(S.code)[f], r = reading(f, d);
    const head = S.focus ? `${elName(f)} in your ${C.word}: ${pic(f, d)}` : headline(S.code);
    const first = A.me.codes().first || {}, grown = S.own && first[ID] && first[ID].code !== S.code;
    return `${S.own ? "" : `<div class="banner">${esc(COPY.shared)}</div>`}
      <div class="top"><button type="button" data-a="dial" aria-label="${esc(COPY.change)}">${flower(S.code, {size:"s"})}</button>
        <div><p class="kick">${esc(ID)} · ${esc(C.name)}</p><h1>${esc(head)}</h1><p class="say">${esc(r.hear)}</p></div></div>
      <div class="els" role="group" aria-label="Elements">${E.map((e, i) => `<button type="button" class="el" data-e="${i + 1}" aria-pressed="${S.focus === i + 1}">${esc(elName(i))} ${A.digits(S.code)[i]}</button>`).join("")}</div>
      <div class="feed">${cards.slice(page * n, page * n + n).map((c, i) => `<button type="button" class="fc" data-f="${page * n + i}"><span class="k">${esc(D.kinds[c.kind])}</span><span class="t">${esc(c.t)}</span><span class="x">${esc(c.x)}</span><span class="y">${esc(c.y)}</span></button>`).join("")}</div>
      <div class="bar"><button type="button" class="pg" data-a="prev" aria-label="Back"${page ? "" : " disabled"}>&lsaquo;</button><span class="pgn">${page + 1} of ${pages}</span><button type="button" class="pg" data-a="next" aria-label="More"${page < pages - 1 ? "" : " disabled"}>&rsaquo;</button>
        <button type="button" class="b q" data-a="hear">${esc(COPY.hear)}</button>${S.own ? `<button type="button" class="b q" data-a="share">${esc(COPY.share)}</button>${grown ? `<button type="button" class="b" data-a="grown">${esc(COPY.grown)}</button>` : ""}` : `<button type="button" class="b" data-a="mine">${esc(COPY.mine)}</button>`}</div>`;
  }
  function openFeed(){ page = 0; address(); show("feed", feedHtml(), onFeed); }
  function onFeed(b){
    const a = b.dataset.a;
    if(b.dataset.e){ const f = Number(b.dataset.e); S.focus = S.focus === f ? 0 : f; page = 0; address(); redraw("feed", feedHtml()); return; }
    if(b.dataset.f){ openCard(cards[Number(b.dataset.f)]); return; }
    if(a === "prev" || a === "next"){ page += a === "next" ? 1 : -1; redraw("feed", feedHtml()); }
    if(a === "hear") hear(b, "elements", S.code);
    if(a === "share") shareSheet();
    if(a === "grown") growth((A.me.codes().first[ID] || {}).code, S.code, true);
    if(a === "dial"){ if(S.own && stack.length > 1) zoomOut(); else mine(); }
    if(a === "mine") mine();
  }
  function mine(){ S.own = true; S.focus = 0; S.code = A.me.codes().codes[ID] || A.balanced(); while(stack.length) drop(); address(); dial(); if(A.me.codes().codes[ID]) openFeed(); }
  function openCard(c){
    const link = c.go === "game" ? at(D.game) : c.go === "home" ? at(onDomain ? D.home.domain : D.home.pages) : c.go && at(c.go);
    show("card", `<article class="one"><p class="kick">${esc(D.kinds[c.kind])} · ${esc(c.y)}</p><h1>${esc(c.t)}</h1>${c.hear ? `<p>${esc(c.hear)}</p>` : ""}<p>${esc(c.x)}</p>
      ${c.step ? `<div class="next"><b>Then, today</b>${esc(c.step)}</div>` : ""}${c.step ? `<p class="note">${esc(COPY.gently)}</p>` : ""}
      <div class="bar" style="justify-content:flex-start">${link ? `<a class="b" href="${esc(link)}"${/^https:/.test(link) && !link.startsWith(ROOT) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${c.kind === "gather" ? "See the gatherings" : c.kind === "read" ? "Read it" : "Open"}</a>` : `<button type="button" class="b" data-a="did">${esc(COPY.did)}</button>`}<button type="button" class="b q" data-a="out">${esc(COPY.out)}</button></div></article>`,
    b => { if(b.dataset.a === "out") zoomOut(); if(b.dataset.a === "did"){ if(me){ me.done = me.done || {}; me.done[c.id] = 1; A.me.saveId(me); } zoomOut(); redraw("feed", feedHtml()); toast(COPY.did_done); } });
  }

  /* ---------- the dial: five numbers, and the address changes as you slide ---------- */
  function dialHtml(note){
    return `<p class="kick">${esc(ID)} · ${esc(C.name)} · ${esc(C.day)}</p><h1>${esc(C.ask)}</h1><p class="say">${esc(note || COPY.dial)}</p>
      <div class="dial"><div id="fl">${flower(S.code, {labels:true})}</div><div class="rows">
        ${E.map((e, i) => { const d = A.digits(S.code)[i]; return `<label class="rw"><span>${esc(elName(i))}</span><input type="range" min="0" max="9" step="1" value="${d}" data-i="${i}" aria-valuetext="${d}, ${W[d]}, ${esc(pic(i, d))}"><output><b>${d}</b>${W[d]}</output></label>`; }).join("")}
        <p class="addr" id="ad">${label(S.code)}</p></div></div>
      <div class="bar"><button type="button" class="b" data-a="open">${esc(COPY.open)}</button><button type="button" class="b q" data-a="hear">${esc(COPY.hear)}</button></div>`;
  }
  function dial(note){
    const el = show("dial", dialHtml(note), b => {
      if(b.dataset.a === "open"){ A.me.set(ID, S.code); S.own = true; openFeed(); }
      if(b.dataset.a === "hear") hear(b, "elements", S.code);
    });
    el.addEventListener("input", ev => {
      const r = ev.target; if(r.dataset.i == null) return;
      const ds = A.digits(S.code), i = Number(r.dataset.i), d = Number(r.value); ds[i] = d; S.code = ds.join("");
      r.setAttribute("aria-valuetext", `${d}, ${W[d]}, ${pic(i, d)}`); r.nextElementSibling.innerHTML = `<b>${d}</b>${W[d]}`;
      el.querySelector("#fl").innerHTML = flower(S.code, {labels:true}); el.querySelector("#ad").innerHTML = label(S.code); address();
    });
  }

  /* ---------- then and now ---------- */
  function growth(a, b, own){
    const x = A.digits(a), y = A.digits(b), lines = x.map((d, i) => { if(d === y[i]) return ""; const nearer = Math.abs(y[i] - 5) < Math.abs(d - 5); return `<li><b>${esc(elName(i))}</b>: ${W[d]} to ${W[y[i]]}${nearer ? ", closer to home" : ""}</li>`; }).filter(Boolean);
    show("growth", `<p class="kick">${esc(ID)} · ${esc(C.name)}</p><h1>${own ? "Then and now" : "Someone's " + esc(C.word) + ", then and now"}</h1>
      <div class="grow"><figure>${flower(a)}<figcaption>Then: ${esc(a)}</figcaption></figure><figure>${flower(b)}<figcaption>Now: ${esc(b)}</figcaption></figure></div>
      <ul class="chg">${lines.join("") || "<li>Holding steady.</li>"}</ul><p class="note">Numbers go up and down all life long. 5 is home, not a trophy.</p>
      <div class="bar">${own ? `<button type="button" class="b" data-a="card">Save the card</button><button type="button" class="b q" data-a="sg">${esc(COPY.share)}</button>` : `<button type="button" class="b" data-a="mine">${esc(COPY.mine)}</button>`}<button type="button" class="b q" data-a="both">Hear both</button></div>`,
    btn => { const k = btn.dataset.a; if(k === "mine") mine(); if(k === "sg") shareSheet(a + "-" + b); if(k === "card") saveCard(b, a);
      if(k === "both"){ btn.disabled = true; A.play(A.voices("elements", ID, a), () => { A.play(A.voices("elements", ID, b), () => { btn.disabled = false; }); }); } });
  }

  /* ---------- 08: the map of all nine ---------- */
  function mapHtml(){
    const mineC = A.me.codes().codes, w = S.whole ? A.digits(S.whole) : null, heard = A.RULES.whole.filter(c => mineC[c]).length, full = S.whole || A.me.codes().whole;
    const tile = c => { const o = D.centers[c], i = A.RULES.whole.indexOf(c), d = w && i > -1 ? w[i] : mineC[c] && S.own ? A.centerDigit(mineC[c]) : null;
      return `<button type="button" class="tile" data-c="${c}" style="--pc:${cvar(c)}">${mineC[c] && S.own ? flower(mineC[c], {size:"xs"}) : flower(c === "08" ? "5555555" : A.balanced(), {size:"xs"})}<span><span class="n">${c}</span><br><span class="t">${esc(o.name)}</span><br><span class="d">${d == null ? esc(o.day.split(", ").pop().replace(/^./, x => x.toUpperCase())) : d + ", " + W[d]}</span></span></button>`; };
    let say = COPY.mapline;
    if(w){ const top = A.RULES.whole.map((c, i) => ({c, d:w[i], p:A.pull(w[i])})).sort((a, b) => b.p - a.p)[0]; say = top.p ? `Your ${D.centers[top.c].word} is ${W[top.d]}. Start there.` : "All seven centers are close to home."; if(!S.own) say = say.replace(/^Your/, "The"); }
    return `${S.own ? "" : `<div class="banner">${esc(COPY.shared)}</div>`}<p class="kick">Evolve Earth 0 to 8</p><h1>${esc(say)}</h1>
      <div class="map">${A.RULES.centers.map(tile).join("")}</div>
      ${full ? `<p class="addr">${label(full)}</p>` : `<p class="note">${esc(fill(COPY.maphave, {n:heard}))}</p>`}
      <div class="bar">${full ? `<button type="button" class="b" data-a="hearall">${esc(COPY.hear)}</button>${S.own ? `<button type="button" class="b q" data-a="shareall">${esc(COPY.share)}</button>` : ""}` : ""}<a class="b ${full ? "q" : ""}" href="${esc(at(D.game))}">Play the game</a></div>`;
  }
  function map(){
    show("map", mapHtml(), b => {
      const c = b.dataset.c, w = S.whole && A.digits(S.whole);
      if(c === "08"){ S.code = S.own && A.me.codes().codes["08"] || A.balanced(); S.own = true; dial(); address(); }
      else if(c){ const i = A.RULES.whole.indexOf(c), mineC = A.me.codes().codes[c]; go(c, S.own && mineC ? mineC : w && i > -1 ? String(w[i]) : ""); }
      if(b.dataset.a === "hearall") hear(b, "centers", S.whole || A.me.codes().whole);
      if(b.dataset.a === "shareall") shareSheet(A.me.codes().whole, true);
    });
  }

  /* ---------- sound, only after a tap ---------- */
  let playing = false;
  function hear(b, kind, code){ if(playing) return; playing = true; const t = b.textContent; b.textContent = "Listening"; if(!A.play(A.voices(kind, ID, code), () => { playing = false; b.textContent = t; })){ playing = false; b.textContent = t; toast("This browser can't play sound."); } }

  /* ---------- sheets ---------- */
  let veil = null, last = null;
  function closeSheet(){ if(!veil) return false; veil.remove(); veil = null; if(last && last.focus) last.focus(); return true; }
  function sheet(html, on){
    closeSheet(); last = document.activeElement; veil = document.createElement("div"); veil.className = "veil";
    veil.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><button type="button" class="sm-l" data-a="x">Close</button>${html}</div>`;
    veil.addEventListener("click", ev => { const b = ev.target.closest("[data-a]"); if(ev.target === veil || b && b.dataset.a === "x") closeSheet(); else if(b && on) on(b); });
    document.body.appendChild(veil); veil.querySelector("button").focus(); return veil;
  }
  function toast(t){ const e = document.createElement("div"); e.className = "toast"; e.setAttribute("role", "status"); e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), 3800); }
  function shareSheet(tail, whole){
    const t = tail || A.tail({code:S.code, focus:S.focus}), url = ROOT + ID + "/" + t;
    sheet(`<h2>Share this address</h2><p>${esc(whole ? COPY.share_whole : fill(/-/.test(t) ? COPY.share_growth : COPY.share_say, {word:C.word}))}</p><p class="addr">${label(t)}</p>
      <div class="bar"><button type="button" class="b" data-a="copy">Copy the link</button>${navigator.share ? `<button type="button" class="b q" data-a="sys">Send it</button>` : ""}${whole ? "" : `<button type="button" class="b q" data-a="card">Save as a card</button>`}</div>`, b => {
      if(b.dataset.a === "copy") (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { b.textContent = "Copied"; }, () => { b.closest(".sheet").querySelector(".addr").textContent = url; });
      if(b.dataset.a === "sys") navigator.share({title:"Evolve Earth " + Number(ID), text:"What does yours say?", url}).catch(() => {});
      if(b.dataset.a === "card"){ const p = t.split("-"); saveCard(p[1] || S.code, p[1] ? p[0] : null); }
    });
  }
  /* The soul growth card, drawn in this browser. It carries the code and nothing else about the person. */
  function saveCard(code, then){
    const X = 1080, Y = 1350, c = document.createElement("canvas"); c.width = X; c.height = Y; const g = c.getContext("2d"), cs = getComputedStyle(document.documentElement), tok = n => cs.getPropertyValue(n).trim();
    const pics = (then ? [then, code] : [code]).map(k => { const s = flower(k).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="870" `).replace(/<circle class="geo"/g, `<circle fill="none" stroke="${tok("--ink-soft")}" stroke-width=".6" opacity=".25"`).replace('<circle class="home"', `<circle fill="none" stroke="${tok("--ink-soft")}" stroke-dasharray="2 4"`).replace('<circle class="core"', `<circle fill="${tok("--ink")}"`)
        .replace(/<path class="echo"/g, `<path fill="none" stroke="${tok("--action")}" opacity=".5"`).replace(/<path class="p (\w+)"/g, (_, z) => `<path fill="${tok("--action")}" fill-opacity="${z === "low" ? .2 : z === "even" ? .42 : .62}" stroke="${tok("--action")}" stroke-width="2"`);
      return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); }); });
    return Promise.all(pics).then(im => {
      g.fillStyle = tok("--bg"); g.fillRect(0, 0, X, Y); g.fillStyle = tok("--soft"); g.beginPath(); g.arc(X / 2, 650, 400, 0, 7); g.fill();
      g.textAlign = "center"; g.fillStyle = tok("--ink-soft"); g.font = `600 30px ${tok("--font-ui")}`;
      if(im.length === 2){ g.drawImage(im[0], 110, 250, 400, 387); g.drawImage(im[1], 410, 430, 600, 580); g.fillText("Then", 310, 670); g.fillText("Now", 710, 1030); } else g.drawImage(im[0], 160, 285, 760, 735);
      g.textAlign = "center"; g.fillStyle = tok("--ink-soft"); g.font = `600 34px ${tok("--font-ui")}`; g.fillText("EVOLVE EARTH " + Number(ID) + " · " + C.name.toUpperCase(), X / 2, 110);
      g.fillStyle = tok("--ink"); let size = 66; const line = then ? "Then and now" : headline(code); do{ g.font = `${tok("--display-weight") || 600} ${size}px ${tok("--font-display")}`; size -= 2; }while(g.measureText(line).width > 960); g.fillText(line, X / 2, 200);
      g.font = `700 74px ${tok("--font-ui")}`; g.fillText(ID + "/" + (then ? then + "-" : "") + code, X / 2, 1130, 980);
      g.fillStyle = tok("--ink-soft"); g.font = `500 34px ${tok("--font-ui")}`; g.fillText("What does yours say?", X / 2, 1200); g.fillText(ROOT.replace(/^https?:\/\//, "") + ID, X / 2, 1260, 980);
      return new Promise(ok => c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `evolve-earth-${ID}-${then ? then + "-" : ""}${code}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Your card is saved."); ok(b); }, "image/png"));
    }).catch(() => toast("This browser couldn't draw the card."));
  }
  function pathSheet(){
    const r = A.me.codes(), n = Object.keys(r.codes).length, k = me && me.done ? Object.keys(me.done).length : 0;
    sheet(`<h2>My path</h2><p>${n} of 9 centers heard, ${k} practice${k === 1 ? "" : "s"} done.</p><p>${esc(COPY.path_say)}</p>
      <div class="bar"><button type="button" class="b" data-a="save">Save my path</button><button type="button" class="b q" data-a="bring">Bring it back</button><button type="button" class="b q" data-a="erase">Erase it all</button></div><input type="file" accept="application/json,.json" hidden>`, b => {
      const f = veil.querySelector("input");
      if(b.dataset.a === "save"){ const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([A.me.pack()], {type:"application/json"})); a.download = "my-evolve-earth-path.json"; a.click(); b.textContent = "Saved"; }
      if(b.dataset.a === "bring"){ f.onchange = () => { const x = f.files[0]; if(!x) return; x.text().then(t => { if(A.me.unpack(t)) location.reload(); else toast("That isn't a saved path."); }); }; f.click(); }
      if(b.dataset.a === "erase"){ if(b.dataset.sure){ A.me.forget(); location.href = ROOT + ID + "/"; } else { b.dataset.sure = 1; b.textContent = "Tap again to erase"; } }
    });
  }
  function blogSheet(){
    sheet(`<h2>The Evolve Earth blog</h2><ul><li>Loading</li></ul><div class="bar"><a class="b q" href="${esc(BASE)}blog/">Open the blog</a></div>`);
    const ul = veil.querySelector("ul");
    fetch(BASE + "blog/feed.json").then(r => r.ok ? r.json() : {items:[]}).then(j => { ul.innerHTML = (j.items || []).slice(0, 5).map(p => `<li><a href="${esc(BASE + "blog/" + String(p.url).split("/blog/").pop())}">${esc(p.title)}</a></li>`).join("") || "<li>The first stories arrive soon.</li>"; }, () => { ul.innerHTML = "<li>The blog couldn't load just now.</li>"; });
  }
  document.getElementById("b-path").onclick = pathSheet;
  document.getElementById("b-blog").onclick = blogSheet;
  document.getElementById("b-care").onclick = () => sheet(`<h2>What this is</h2><p>${esc(COPY.care)}</p><p><b>${esc(COPY.care_now)}</b></p><div class="bar"><a class="b" href="tel:988">Call 988 (US)</a><a class="b q" href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">Find a line near you</a></div>`);

  /* ---------- wheel, pinch, keys: always Z ---------- */
  let gate = 0;
  addEventListener("wheel", ev => { ev.preventDefault(); if(veil) return; const t = Date.now(); if(t < gate || Math.abs(ev.deltaY) < 12) return; gate = t + 700; if(ev.deltaY > 0) zoomOut(); else zoomIn(ev.target); }, {passive:false});
  function zoomIn(target){
    const top = stack[stack.length - 1]; if(!top) return; const near = target && target.closest && target.closest(".fc,.tile,[data-a=open]"); if(near) return near.click();
    const b = top.el.querySelector("[data-a=open],.fc,.tile"); if(b) b.click();
  }
  let pinch = 0; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  addEventListener("touchstart", ev => { if(ev.touches.length === 2) pinch = dist(ev.touches); }, {passive:true});
  addEventListener("touchmove", ev => { if(ev.touches.length === 2 && pinch){ const k = dist(ev.touches) / pinch; if(k > 1.25){ pinch = 0; zoomIn(ev.target); } else if(k < .8){ pinch = 0; zoomOut(); } } }, {passive:true});
  addEventListener("keydown", ev => { if(ev.key === "Escape") zoomOut(); else if(!veil && stack.length && stack[stack.length - 1].name === "feed" && /^Arrow(Left|Right)$/.test(ev.key)){ const b = stack[stack.length - 1].el.querySelector(`[data-a=${ev.key === "ArrowRight" ? "next" : "prev"}]:not([disabled])`); if(b) b.click(); } });
  let rs = 0; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { if(stack.some(l => l.name === "feed")) redraw("feed", feedHtml()); stack.forEach(l => fit(l.el)); }, 120); });
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => stack.forEach(l => fit(l.el)));

  /* ---------- arrive ---------- */
  function start(){
    while(stack.length) drop();
    const path = (/\/0[0-8]\/(.*)$/.exec(location.pathname) || [])[1] || "", q = decodeURIComponent(location.search.slice(1)), hsh = location.hash.slice(1);
    const fromPath = path.replace(/index\.html$/, ""), codeQ = /^[0-9][0-9\/-]*$/.test(q) ? q : "", tail = fromPath || codeQ || hsh, shared = !!(fromPath || codeQ);
    const a = A.parse(ID, tail), mineC = A.me.codes().codes[ID];
    S = {code:mineC || A.balanced(), own:true, focus:0, whole:null};
    if(a && a.bad) toast(COPY.bad);
    if(a && a.kind === "centers"){ S.whole = a.code; S.own = !shared || a.code === A.me.codes().whole; S.code = null; address(); return map(); }
    if(ID === "08" && !(a && a.kind === "elements")){ S.code = null; S.whole = A.me.codes().whole || null; address(); return map(); }
    if(a && a.kind === "one"){ const d = Number(a.code); address(); return dial(fill(COPY.one, {word:C.word, d, w:W[d]})); }
    if(a && a.kind === "elements"){
      S.code = a.code; S.focus = a.focus; S.own = !shared || a.code === mineC;
      if(ID === "08") map();
      if(a.then){ if(S.own) dial(); growth(a.then, a.code, S.own); try{ history.replaceState(null, "", ROOT + ID + "/" + (S.own ? "#" : "") + A.tail(a)); }catch(e){} return; }
      if(S.own) dial(); return openFeed();
    }
    address(); dial(); if(mineC) openFeed();
  }
  addEventListener("hashchange", start);
  start();
  window.SoulMapApp = {start, state:() => S, stack, feed, saveCard, flower};

  /* Joseph's review layer: Approve or Feedback on every sentence. Only with ?review=1. */
  if(/[?&]review=1/.test(location.search)){ const s = document.createElement("script"); s.src = BASE + "home/review-layer.js"; s.onload = () => { if(window.ObjectPicker) ObjectPicker.init({site:"evolve-earth-0-8", mount:document.querySelector(".sm-ft nav"), roots:{Readings:D.readings, Items:D.items, Centers:D.centers, Words:D.copy}, skip:(id, key) => ["id","kind","when","go","key","chakra"].includes(key) || /\.(c|up|down|links|houses|gifts)\./.test(id), onChange:start}); }; document.body.appendChild(s); }
})();
