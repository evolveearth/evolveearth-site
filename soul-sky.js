/* Soul Sky (Dec 30 2026): reads the weather where a visitor roughly is and names the element in the air.
   One small script for every Evolve Earth listening site. It refuses to run on Closing Claims and PrepRestore.

   Where:   the visitor's time zone names a city (Pacific/Honolulu gives Honolulu). No permission prompt, no exact position.
            SoulSky.exact() asks the browser for the real position, only when the visitor taps for it; it is rounded to about 10 km.
   Weather: Open-Meteo (open-meteo.com), no key. Only the city name or the rounded position is sent. Nothing else leaves the device.
   Kept:    one reading on this device, refreshed after 45 minutes.

   Use:  SoulSky.read().then(s => { if(s) ... });   SoulSky.cached();   SoulSky.say(s);   SoulSky.exact();   SoulSky.coarse()
   s = {el:"earth"|"water"|"fire"|"wind"|null, word:"Rain", place:"Honolulu", exact:false, temp, feels, humid, wind, code, day, at}
   Temperatures are Celsius, wind is kilometers an hour, code is the World Meteorological Organization weather code. */
(function(root){
  "use strict";
  const KEY = "ee_soul_sky_v1", PLACE = "ee_soul_sky_place_v1", FRESH = 45 * 60 * 1000, KEEP = 3 * 60 * 60 * 1000;
  const EXCLUDED = ["closingclaims.com","preprestore.com"];
  const NAME = {earth:"Earth", water:"Water", fire:"Fire", wind:"Wind"};
  const allowed = () => !(root.location && EXCLUDED.some(d => root.location.hostname === d || root.location.hostname.endsWith("." + d)));
  const get = k => { try{ return JSON.parse(root.localStorage.getItem(k)); }catch(e){ return null; } };
  const put = (k, v) => { try{ root.localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
  const json = (u, ms = 6000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(u, {signal:c.signal}).then(r => r.ok ? r.json() : null).finally(() => clearTimeout(t)); };

  /* The element in the air. Water: rain, storm, fog, heavy damp. Wind: strong wind, or dry moving air.
     Fire: heat. Earth: snow, frost, or cold still cloud. A mild day names no element. */
  function element(w){
    const c = w.code, fog = c === 45 || c === 48, snow = (c >= 71 && c <= 77) || c === 85 || c === 86;
    const rain = (c >= 51 && c <= 67) || (c >= 80 && c <= 82);
    if(c >= 95) return {el:"water", word:"Storm"};
    if(snow) return {el:"earth", word:"Snow"};
    if(rain) return {el:"water", word:"Rain"};
    if(fog) return {el:"water", word:"Fog"};
    if(w.wind >= 30) return {el:"wind", word:"Strong wind"};
    if(w.feels >= 33 || (w.feels >= 29 && c <= 2)) return {el:"fire", word:"Heat"};
    if(w.feels <= 2) return {el:"earth", word:"Frost"};
    if(w.humid >= 88) return {el:"water", word:"Heavy damp air"};
    if(c === 3 && w.wind < 8 && w.feels <= 12) return {el:"earth", word:"Cold still cloud"};
    if(w.humid <= 30 && w.wind >= 15) return {el:"wind", word:"Dry moving air"};
    return {el:null, word: c <= 1 ? (w.day ? "Clear sky" : "Clear night") : c === 2 ? "Soft cloud" : "Cloud"};
  }

  function zoneCity(){
    let tz = ""; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; }catch(e){}
    const parts = tz.split("/");
    if(parts.length < 2 || /^(Etc|GMT|UTC|US|Canada|Brazil|Mexico|Chile|SystemV)$/i.test(parts[0])) return null;
    return {tz, city: parts[parts.length - 1].replace(/_/g, " ")};
  }
  function place(){
    const p = get(PLACE), z = zoneCity();
    if(p && p.exact) return Promise.resolve(p);
    if(!z) return Promise.resolve(null);
    if(p && p.tz === z.tz) return Promise.resolve(p);
    return json("https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=" + encodeURIComponent(z.city)).then(r => {
      const list = (r && r.results) || [], hit = list.find(x => x.timezone === z.tz) || list[0];
      if(!hit) return null;
      const out = {tz:z.tz, place:hit.name, lat:Math.round(hit.latitude * 10) / 10, lon:Math.round(hit.longitude * 10) / 10, exact:false};
      put(PLACE, out); return out;
    });
  }
  function weather(p){
    return json("https://api.open-meteo.com/v1/forecast?latitude=" + p.lat + "&longitude=" + p.lon + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day").then(r => {
      const c = r && r.current; if(!c || typeof c.weather_code !== "number") return null;
      const w = {temp:c.temperature_2m, feels:c.apparent_temperature, humid:c.relative_humidity_2m, wind:c.wind_speed_10m, code:c.weather_code, day:!!c.is_day};
      const s = Object.assign({place:p.place, exact:!!p.exact, at:Date.now()}, w, element(w));
      put(KEY, s); return s;
    });
  }
  function cached(){ if(!allowed()) return null; const s = get(KEY); return s && Date.now() - s.at < KEEP ? s : null; }
  let going = null;
  function read(force){
    if(!allowed() || !root.fetch) return Promise.resolve(null);
    const s = get(KEY); if(!force && s && Date.now() - s.at < FRESH) return Promise.resolve(s);
    if(going) return going;
    going = place().then(p => p ? weather(p) : null).catch(() => null).then(x => { going = null; return x || cached(); });
    return going;
  }
  /* Only on the visitor's own tap. The browser asks them first. */
  function exact(){
    if(!allowed() || !root.navigator || !root.navigator.geolocation) return Promise.resolve(null);
    return new Promise(done => root.navigator.geolocation.getCurrentPosition(g => {
      put(PLACE, {tz:(zoneCity() || {}).tz || "", place:"you", lat:Math.round(g.coords.latitude * 10) / 10, lon:Math.round(g.coords.longitude * 10) / 10, exact:true});
      read(true).then(done);
    }, () => done(null), {maximumAge:3600000, timeout:10000}));
  }
  function coarse(){ try{ root.localStorage.removeItem(PLACE); }catch(e){} return read(true); }
  function say(s){ return !s ? "" : s.word + (s.exact ? " where you are" : " near " + s.place) + "." + (s.el ? " " + NAME[s.el] + " in the air." : ""); }

  root.SoulSky = {read, cached, exact, coarse, say, element, allowed};
})(typeof window !== "undefined" ? window : globalThis);
