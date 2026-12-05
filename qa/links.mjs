// node qa/links.mjs : every Source link the pages show -> HTTP status, and whether the page text states the date.
import { rows } from "../rows.js";
import { RULES } from "../rules.js";
const by = new Map();
for (const r of rows) if (r.source) (by.get(r.source) ?? by.set(r.source, new Set()).get(r.source)).add(r.date);
for (const r of RULES.values()) if (r.source) (by.get(r.source) ?? by.set(r.source, new Set()).get(r.source)).add(r.date);
const M = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const forms = d => { const [y, m, dd] = d.split("-"), mo = M[+m - 1], n = +dd;
  return [d, `${mo} ${n}, ${y}`, `${n} ${mo} ${y}`, `${mo.slice(0, 3)} ${n}, ${y}`, `${n} ${mo.slice(0, 3)} ${y}`, `${y}/${m}/${dd}`, `${mo} ${n} ${y}`, `${mo.slice(0, 3)}. ${n}, ${y}`, `${m}/${dd}/${y}`]; };
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const out = [];
const list = [...by];
let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < list.length) {
    const [url, dates] = list[i++];
    let status, final, text = "";
    try { const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,*/*" }, redirect: "follow", signal: AbortSignal.timeout(25000) });
      status = r.status; final = r.url; text = (await r.text()).replace(/<[^>]+>/g, " ").replace(/&nbsp;|\s+/g, " "); }
    catch (e) { status = "ERR " + (e.cause?.code || e.name); }
    const ds = [...dates].filter(Boolean);
    const missing = ds.filter(d => !forms(d).some(f => text.toLowerCase().includes(f.toLowerCase())));
    out.push({ url, status, redirected: final && final !== url ? final : "", dates: ds.length, missing });
  }
}));
out.sort((a, b) => String(a.status).localeCompare(String(b.status)) || a.url.localeCompare(b.url));
for (const o of out) console.log(`${o.status}\t${o.missing.length}/${o.dates} missing\t${o.url}${o.redirected ? "  -> " + o.redirected : ""}${o.missing.length ? "\t[" + o.missing.slice(0, 6).join(",") + (o.missing.length > 6 ? ",…" : "") + "]" : ""}`);
console.log("urls", out.length, "non-200", out.filter(o => o.status !== 200).length);
