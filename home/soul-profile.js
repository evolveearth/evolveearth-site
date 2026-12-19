/* Soul Profile + custom feeds for Evolve Earth sites (Dec 19 2026).
   One small script any of Joseph's sites can load, except Closing Claims and PrepRestore, which it refuses to run on.

   What it does:
     1. Finds the visitor's Soul Signature: on this device (after they play the game here), or from the shared
        profile store after they sign in with Google, so it follows them to every Evolve Earth site.
     2. Shows one line at the top: "Have you already done your Soul Signature? Sign in so we can listen to you better."
     3. Ranks a page's feed for that person: their knotted center, their medicine element, their body and mind type,
        and what the Power Yoga Diet Clock says right now. Every item says in a few words why it is there.

   Use on a page:
     1. a div with id "soul-prompt", 2. this file in a script tag, 3. then:
       SoulProfile.setup({ endpoint: "https://profile.evolveearth.com", clientId: "<Google sign-in client id>",
                           gameUrl: "https://evolveearth.com/soul-signature/" });
       SoulProfile.prompt(document.getElementById("soul-prompt"), { onChange: p => render(SoulFeed.rank(items, p)) });
   Feed items look like: {title, text, centers:["root"], els:["earth"], when:"morning"|"evening"|null, kind:"practice"}
*/
(function(){
  "use strict";
  const KEY = "ee_soul_profile_v1", TOKEN = "ee_soul_google_token";
  const EXCLUDED = ["closingclaims.com", "preprestore.com"];
  const COUNTER = {earth:["fire","wind"], fire:["earth","water"], wind:["earth","water"], water:["earth","fire"]};
  const EL = {earth:"Earth", water:"Water", fire:"Fire", wind:"Wind"};
  const CENTER = {threshold:"Threshold", root:"Root", sacral:"Sacral", solar:"Solar plexus", heart:"Heart", throat:"Throat", thirdeye:"Third eye", crown:"Crown", full:"Full Spectrum"};
  const WINDOWS = [[2,6,"wind","Wind before dawn"],[6,10,"earth","Earth morning"],[10,14,"fire","Fire midday"],[14,18,"wind","Wind afternoon"],[18,22,"earth","Earth evening"],[22,26,"fire","Fire night"]];
  const WORDS = {
    ask: "Have you already done your Soul Signature? Sign in so we can listen to you better.",
    play: "Play it first",
    signin: "Sign in with Google",
    noKey: "Google sign-in turns on once this site has its Google sign-in key.",
    welcome: "Welcome back. This page is tuned to you.",
    off: "Turn this off",
    offDone: "Done. This site no longer uses your Soul Signature."
  };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const excluded = (h = location.hostname) => EXCLUDED.some(d => h === d || h.endsWith("." + d));
  const cfg = {endpoint:null, clientId:null, gameUrl:"soul-signature.html"};

  function clockNow(d = new Date()){ let h = d.getHours() + d.getMinutes()/60; if(h < 2) h += 24; const w = WINDOWS.find(x => h >= x[0] && h < x[1]) || WINDOWS[1]; return {el:w[2], name:w[3], hour:d.getHours()}; }
  function local(){ try{ return JSON.parse(localStorage.getItem(KEY)); }catch(e){ return null; } }
  async function api(method, body){
    if(!cfg.endpoint) return null;
    const r = await fetch(cfg.endpoint.replace(/\/$/,"") + "/v1/profile", {method, headers:{"content-type":"application/json"}, body:JSON.stringify(body)});
    if(!r.ok) return null; return r.json();
  }
  function loadGoogle(){
    return new Promise((ok, no) => {
      if(window.google && google.accounts && google.accounts.id) return ok();
      const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }
  async function signIn(){
    if(!cfg.clientId || !cfg.endpoint) throw new Error("no-key");
    await loadGoogle();
    return new Promise(ok => {
      google.accounts.id.initialize({client_id: cfg.clientId, callback: r => { sessionStorage.setItem(TOKEN, r.credential); ok(r.credential); }, auto_select:false, use_fedcm_for_prompt:true});
      google.accounts.id.prompt();
    });
  }
  /* The profile for this visitor: the shared store when signed in, else this device. Local plays are saved up to the
     shared store when the visitor is signed in and chose "remember my signature" in the game. */
  async function get(){
    if(excluded()) return null;
    const mine = local(), token = sessionStorage.getItem(TOKEN);
    if(token){
      try{
        if(mine){ await api("PUT", {token, profile:mine}); return mine; }
        const r = await api("POST", {token}); if(r && r.profile) return r.profile;
      }catch(e){}
    }
    return mine;
  }
  async function forget(){
    try{ localStorage.removeItem(KEY); }catch(e){}
    const token = sessionStorage.getItem(TOKEN); if(token){ try{ await api("DELETE", {token}); }catch(e){} }
  }

  function prompt(el, opt = {}){
    if(!el || excluded()) return;
    const draw = async () => {
      const p = await get();
      if(p){
        const bits = [p.body ? EL[p.body] + " body" : "", p.mind ? EL[p.mind] + " mind" : "", p.knot ? "listening to your " + CENTER[p.knot] : ""].filter(Boolean).join(" · ");
        el.innerHTML = `<div class="sp-bar"><span><b>${esc(WORDS.welcome)}</b> <small>${esc(bits)}</small></span><button type="button" class="sp-link" data-sp="off">${esc(WORDS.off)}</button></div>`;
      } else {
        const can = !!(cfg.clientId && cfg.endpoint);
        el.innerHTML = `<div class="sp-bar"><span>${esc(WORDS.ask)}</span><span class="sp-row"><a class="sp-btn" href="${esc(cfg.gameUrl)}">${esc(WORDS.play)}</a><button type="button" class="sp-btn ghost" data-sp="in" ${can?"":"disabled title=\"" + esc(WORDS.noKey) + "\""}>${esc(WORDS.signin)}</button></span>${can?"":`<small class="sp-note">${esc(WORDS.noKey)}</small>`}</div>`;
      }
      if(opt.onChange) opt.onChange(p);
    };
    el.addEventListener("click", async ev => {
      const a = ev.target.closest("[data-sp]"); if(!a) return;
      if(a.dataset.sp === "off"){ await forget(); el.innerHTML = `<div class="sp-bar"><span>${esc(WORDS.offDone)}</span></div>`; if(opt.onChange) opt.onChange(null); setTimeout(draw, 2500); }
      if(a.dataset.sp === "in"){ try{ await signIn(); await draw(); }catch(e){} }
    });
    draw();
  }

  /* ---------- custom feed ---------- */
  function score(it, p, now){
    let s = 1; const why = [];
    const els = it.els || [], cs = it.centers || [];
    if(p){
      const med = COUNTER[p.element] || [];
      if(p.knot && cs.includes(p.knot)){ s += 3; why.push("for your " + CENTER[p.knot]); }
      else if((p.startsIn && cs.includes(p.startsIn)) || (p.helper && cs.includes(p.helper))){ s += 2; why.push("for your " + CENTER[cs.includes(p.startsIn) ? p.startsIn : p.helper]); }
      const m = els.find(e => med.includes(e)); if(m){ s += 3; why.push(EL[m] + " is your medicine"); }
      if(p.element && els.includes(p.element) && it.kind !== "practice"){ s -= 1; }
      if((p.body && els.includes(p.body)) || (p.mind && els.includes(p.mind))){ s += 1; if(!why.length) why.push("meets your " + EL[els.includes(p.body) ? p.body : p.mind] + " nature"); }
    }
    if(els.includes(now.el)){ s += 2; why.push("right for " + now.name); }
    const morning = now.hour >= 4 && now.hour < 12, evening = now.hour >= 17 || now.hour < 4;
    if(it.when === "morning" && morning || it.when === "evening" && evening){ s += 1; if(why.length < 2) why.push("good for this time of day"); }
    if(it.when === "morning" && evening || it.when === "evening" && morning) s -= 2;
    return {s, why: why.slice(0, 2).join(" · ")};
  }
  function rank(items, profile, d = new Date()){
    const now = clockNow(d);
    return items.map((it, i) => { const r = score(it, profile, now); return Object.assign({}, it, {score:r.s, why:r.why, i}); })
      .sort((a, b) => b.score - a.score || a.i - b.i);
  }

  const CSS = `.sp-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border:1px solid var(--hair,rgba(226,194,122,.25));border-radius:16px;background:var(--soft,rgba(255,236,190,.05));font-size:13.5px;line-height:1.4}
  .sp-bar small{color:var(--ink-soft,#aaa)} .sp-row{display:flex;gap:6px;flex-wrap:wrap} .sp-note{flex-basis:100%;font-size:11px}
  .sp-btn{font:inherit;font-size:12.5px;font-weight:600;border-radius:999px;padding:7px 13px;border:0;background:var(--gold,#e2c27a);color:var(--on-gold,#1a140a);text-decoration:none;cursor:pointer}
  .sp-btn.ghost{background:transparent;color:var(--ink,#f6efe0);border:1px solid var(--hair,#555)} .sp-btn[disabled]{opacity:.5;cursor:not-allowed}
  .sp-link{font:inherit;font-size:12px;background:none;border:0;color:var(--gold,#e2c27a);cursor:pointer;text-decoration:underline}`;
  function setup(c){ Object.assign(cfg, c || {}); if(!document.getElementById("sp-css")){ const st = document.createElement("style"); st.id = "sp-css"; st.textContent = CSS; document.head.appendChild(st); } }

  window.SoulProfile = {setup, get, prompt, forget, signIn, local, excluded, clockNow, WORDS};
  window.SoulFeed = {rank, score};
})();
