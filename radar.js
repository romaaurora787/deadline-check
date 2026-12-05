// The Specfaro site's "Deadlines" section and "Closing soon" rail, drawn from rows.js.
// Loaded at runtime by the site (frontend/src/main.tsx), so the data lives in one place: /deadline/.
import { rows, CATS, fmt, host } from "./rows.js?v=1205npm";

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const when = r => r.when === "upgrade" ? "On upgrade" : r.when === "passed" ? "Passed" : `In ${r.days} day${r.days === 1 ? "" : "s"}`;
const n = f => rows.filter(f).length;

// Groups for the Checks folders: one folder per source area.
const GROUP = r => r.cat !== "AI models" ? r.cat
  : r.who === "OpenAI" ? "OpenAI"
  : r.who === "Anthropic" ? "Anthropic"
  : /^Google/.test(r.who) ? "Google Gemini"
  : /^(Mistral|xAI|Cohere)$/.test(r.who) ? "Mistral · xAI · Cohere"
  : /Bedrock|Azure/.test(r.who) ? "Bedrock · Azure"
  : "Model routers";
export function folders() {
  const by = new Map();
  for (const r of rows) (by.get(GROUP(r)) ?? by.set(GROUP(r), []).get(GROUP(r))).push(r);
  return [...by].map(([label, list]) => {
    const next = list.filter(r => r.when !== "passed" && r.date).slice(0, 4);
    const shown = next.length ? next : list.slice(0, 4);
    const soon = list.filter(r => r.when === "soon").length;
    return {
      label, count: list.length,
      meta: `${list.length} deadline${list.length === 1 ? "" : "s"}${soon ? ` · ${soon} within 30 days` : ""}`,
      // The folder shows its last four files at the front, so the soonest goes last.
      files: shown.map(r => ({ name: r.what, meta: r.date ? fmt(r.date) : "On upgrade", href: r.source })).reverse(),
    };
  }).sort((a, b) => b.count - a.count);
}

export function counts() {
  return { total: rows.length, soon: n(r => r.when === "soon"), half: n(r => r.when === "soon" || r.when === "near"), passed: n(r => r.when === "passed"), sources: new Set(rows.map(r => r.source)).size };
}

// Section: stat grid, category chips, search and the soonest rows. The full list (chart, CSV,
// JSON) is /deadline/deadlines.html.
export function mountRadar(el) {
  const c = counts();
  const state = { cat: "", q: "", shown: 12 };
  el.innerHTML = `
    <div class="knowledge-grid radar-stats">
      <div><span class="knowledge-label">Tracked deadlines</span><strong>${c.total}</strong><small>From ${c.sources} official vendor pages</small></div>
      <div><span class="knowledge-label">Next 30 days</span><strong>${c.soon}</strong><small>Model shutdowns, runtimes, CI and API removals</small></div>
      <div><span class="knowledge-label">Next 6 months</span><strong>${c.half}</strong><small>Time to plan the move, not rush it</small></div>
      <div><span class="knowledge-label">Already passed</span><strong>${c.passed}</strong><small>Code still calling these is broken or unpatched</small></div>
    </div>
    <div class="radar-controls">
      <div class="radar-chips" role="group" aria-label="Category">${["", ...CATS].map(k => `<button type="button" class="radar-chip" data-cat="${esc(k)}" aria-pressed="${!k}">${esc(k || "Everything")} <span>${k ? n(r => r.cat === k) : rows.length}</span></button>`).join("")}</div>
      <input class="radar-search" type="search" placeholder="Search: gpt-5, bedrock, node 18, stripe" aria-label="Search deadlines" autocomplete="off" spellcheck="false">
    </div>
    <p class="radar-count" role="status"></p>
    <ol class="radar-list"></ol>
    <div class="radar-foot"><button type="button" class="button tertiary radar-more">Show more</button><a class="text-button" href="/deadline/deadlines.html">Open the full list: chart, filters, CSV and JSON</a></div>`;
  const list = el.querySelector(".radar-list"), count = el.querySelector(".radar-count"), more = el.querySelector(".radar-more");
  const draw = () => {
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = rows.filter(r => (!state.cat || r.cat === state.cat) && words.every(w => r.text.includes(w)));
    count.textContent = `${hits.length} deadline${hits.length === 1 ? "" : "s"}${state.cat ? ` in ${state.cat}` : ""}${state.q ? ` matching “${state.q}”` : ""}, soonest first.`;
    list.innerHTML = hits.slice(0, state.shown).map(r => `<li class="radar-row" data-when="${r.when}">
      <span class="radar-when"><b>${r.date ? fmt(r.date) : "No date"}</b><small>${when(r)}</small></span>
      <span class="radar-what"><code>${esc(r.what)}</code><small>${esc(r.who)} · ${esc(r.cat)}</small></span>
      <span class="radar-happens">${esc(r.happens)}${r.replacement ? `<small>Use ${esc(r.replacement)}</small>` : ""}</span>
      <a class="radar-src" href="${esc(r.source)}" target="_blank" rel="noopener noreferrer">${esc(host(r.source))}</a></li>`).join("")
      || `<li class="radar-empty">Nothing matches. Try fewer words or another category.</li>`;
    more.hidden = hits.length <= state.shown;
  };
  el.querySelector(".radar-chips").onclick = e => {
    const b = e.target.closest(".radar-chip"); if (!b) return;
    state.cat = b.dataset.cat; state.shown = 12;
    for (const x of el.querySelectorAll(".radar-chip")) x.setAttribute("aria-pressed", x === b);
    draw();
  };
  el.querySelector(".radar-search").oninput = e => { state.q = e.target.value; state.shown = 12; draw(); };
  more.onclick = () => { state.shown += 24; draw(); };
  draw();
}

// Side rail: the next five upcoming deadlines, collapsible, linking to the section.
export function mountSide(el) {
  // ponytail: skip platform-only and region-dependent model rows; they are warnings, not shutdowns.
  // One line per provider and date, so a 12-model shutdown is one entry, not twelve.
  const groups = [];
  for (const r of rows) {
    if (!r.date || r.days < 0 || /^retire/.test(r.happens)) continue;
    const g = groups.find(g => g.who === r.who && g.date === r.date);
    if (g) g.ids.push(r.what); else if (groups.length < 3) groups.push({ who: r.who, date: r.date, days: r.days, source: r.source, ids: [r.what] });
  }
  const d = n => n === 0 ? "Today" : `${n}d`;
  let open = !matchMedia("(max-width: 640px)").matches; // phones start folded
  try { const s = sessionStorage.getItem("closing-soon"); if (s) open = s !== "closed"; } catch {}
  const first = groups[0];
  el.innerHTML = `
    <button type="button" class="cs-toggle" aria-expanded="${open}" aria-controls="cs-body"><span class="cs-dot" aria-hidden="true"></span>Closing soon${first ? `<span class="cs-next">${esc(first.ids[0])} · ${d(first.days)}</span>` : ""}</button>
    <div id="cs-body" class="cs-body"${open ? "" : " hidden"}>
      <ol>${groups.map(g => `<li><a href="${esc(g.source)}" target="_blank" rel="noopener noreferrer"><b>${d(g.days)}</b><span><code>${esc(g.ids[0])}</code><small>${esc(g.who)} · ${fmt(g.date).replace(/ \d{4}$/, "")}${g.ids.length > 1 ? ` · +${g.ids.length - 1} more` : ""}</small></span></a></li>`).join("")}</ol>
      <a class="cs-all" href="#deadlines">All ${rows.length} deadlines</a>
    </div>`;
  el.hidden = false;
  const t = el.querySelector(".cs-toggle"), body = el.querySelector(".cs-body");
  el.classList.toggle("is-open", open);
  t.onclick = () => { open = !open; body.hidden = !open; el.classList.toggle("is-open", open); t.setAttribute("aria-expanded", open); try { sessionStorage.setItem("closing-soon", open ? "open" : "closed"); } catch {} };
}
