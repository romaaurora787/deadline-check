// node verify-mark.mjs <file.json> <listKey> <idKey|-> <dateKey|-> : sets e.verified on each entry.
// Verified = source page loads, id (unless "-") is on it, and either the quote is on it or, for
// table pages, the entry's date appears within 800 chars after one mention of the id.
import { readFileSync, writeFileSync } from "node:fs";
const [file, key, idKey, dateKey] = process.argv.slice(2), cache = new Map();
const norm = s => s.replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;|&rsquo;|’/g, "'").replace(/[`*]/g, "").replace(/\s+/g, " ").toLowerCase();
const page = u => { if (!cache.has(u)) cache.set(u, fetch(u, { headers: { "user-agent": "Mozilla/5.0", "accept-language": "en-US,en;q=0.9" } }).then(r => r.ok ? r.text() : "").then(norm).catch(() => "")); return cache.get(u); };
const M = ["january","february","march","april","may","june","july","august","september","october","november","december"];
const forms = d => { const [y, m, day] = d.split("-"), mo = M[+m - 1], n = +day; return [d, `${mo} ${n}, ${y}`, `${mo.slice(0,3)} ${n}, ${y}`, `${mo.slice(0,3)}. ${n}, ${y}`, `${n} ${mo} ${y}`, `${n} ${mo.slice(0,3)} ${y}`, `${m}/${day}/${y}`, `${+m}/${n}/${y}`]; };
const j = JSON.parse(readFileSync(file, "utf8")); const list = key.split(".").reduce((o, k) => o[k], j);
const why = {};
for (const e of list) {
  const t = await page(e.source), id = idKey === "-" ? "" : String(e[idKey]).toLowerCase();
  const date = dateKey !== "-" && /^\d{4}-\d\d-\d\d$/.test(e[dateKey] ?? "") ? e[dateKey] : null;
  let near = false;
  if (id && date) for (let i = t.indexOf(id); i >= 0 && !near; i = t.indexOf(id, i + 1)) near = forms(date).some(f => t.slice(i, i + id.length + 800).includes(f));
  const r = !t ? "page empty" : id && !t.includes(id) ? "id missing" : (e.quote && t.includes(norm(e.quote))) || near ? "ok" : "quote/date missing";
  e.verified = r === "ok"; (why[r] ??= []).push(`${e[idKey] ?? e.name} | ${e.source}`);
}
writeFileSync(file, JSON.stringify(j, null, 2) + "\n");
console.log(`${file}: ${list.filter(e => e.verified).length}/${list.length} verified`);
for (const [r, a] of Object.entries(why)) if (r !== "ok") { console.log(` ${r}: ${a.length}`); a.forEach(x => console.log("   " + x)); }
