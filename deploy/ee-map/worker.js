/* evolveearth.com/00 to /08. A coded address like /04/35825 hops to /04/?35825; the page reads it and puts the address back. */
export default {
  async fetch(req, env){
    const u = new URL(req.url), m = /^\/(0[0-8])\/([0-9][0-9\/-]{0,18})$/.exec(u.pathname);
    if(m) return new Response(null, {status:302, headers:{location:`/${m[1]}/?${m[2].replace(/\/+$/, "")}`, "referrer-policy":"no-referrer", "x-robots-tag":"noindex"}});
    const r = await env.ASSETS.fetch(req);
    return r.status === 404 && /^\/0[0-8]\//.test(u.pathname) ? Response.redirect(new URL(u.pathname.slice(0, 4), u).href, 302) : r;
  }
};
