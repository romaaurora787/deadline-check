// Light, language-aware reading of source text for rules.js. Two jobs:
// 1. mask(): blank out comments and docstrings (same length, so columns stay put).
// 2. literals(): for code files, the bracket literal (list, dict, tuple, enum, type union) around
//    each quoted string, so rules.js can tell a catalogue of model IDs from a call that sends one.
// No parser: a quote/comment/bracket state machine. Where it guesses wrong (regex literals holding
// quotes, nested template literals) it errs toward reporting, never toward hiding a call.

const C_LIKE = /\.(js|mjs|cjs|jsx|ts|tsx|mts|cts|go|java|kt|kts|cs|rs|swift|scala|dart|c|cc|cpp|h|hpp|tf|hcl)$/i;
export function langOf(path, text) {
  if (/\.ipynb$/i.test(path)) return "ipynb";
  if (/\.pyw?$/i.test(path)) return "py";
  if (/\.php$/i.test(path)) return "php";
  if (/\.rb$/i.test(path)) return "rb";
  if (C_LIKE.test(path)) return "c";
  if (/\.json$/i.test(path)) return "json";
  if (/(^|\/)Dockerfile[^/]*$|\.dockerfile$/i.test(path)) return "docker";
  if (/\.(ini|cfg)$/i.test(path)) return "ini";
  if (/\.(ya?ml|toml|conf|properties|env|sh)$|(^|\/)\.env[\w.-]*$|(^|\/)\.(nvmrc|node-version|python-version|ruby-version|tool-versions)$/i.test(path)) return "yaml";
  if (/^#!.*python/.test(text)) return "py";
  return "other";
}

// hash: # comments; slash: // comments; block: /* */; triple: Python """ strings; q: string quotes.
// yaml: # starts a comment only at line start or after whitespace.
const SYN = {
  py: { hash: 1, triple: 1, q: `"'` },
  rb: { hash: 1, q: `"'` },
  php: { hash: 1, slash: 1, block: 1, star: 1, q: `"'` },
  c: { slash: 1, block: 1, star: 1, q: `"'\`` },
  yaml: { hash: 1, yaml: 1, q: `"'` },
  json: { q: `"` },
  other: { q: `"'` },
};
const LEADING = { docker: /^\s*#/, ini: /^\s*[#;]/, other: /^\s*(#|\/\/|\/\*|\*)/ };

const closeAt = (s, from, q) => {
  for (let k = from; k < s.length; k++) {
    if (s[k] === "\\") k++;
    else if (s.startsWith(q, k)) return k;
  }
  return -1;
};

export function mask(lang, lines) {
  if (lang === "ipynb") // notebook source lines are JSON strings: "    # llm = ChatOpenAI(model=\"o3\")\n",
    return lines.map(l => { const m = l.match(/^\s*"((?:[^"\\]|\\.)*)"\s*,?\s*$/); let s = null; try { s = m && JSON.parse(`"${m[1]}"`); } catch {} return s != null && /^\s*#/.test(s) ? " ".repeat(l.length) : l; });
  if (LEADING[lang] && lang !== "other") return lines.map(l => LEADING[lang].test(l) ? " ".repeat(l.length) : l);
  const S = SYN[lang], out = [];
  let st = null, prev = ""; // st: { block } inside /* */, or { q, doc } inside a multi-line string
  for (const line of lines) {
    const ch = line.split(""), n = line.length, blank = (a, b) => { for (let k = a; k < b; k++) ch[k] = " "; };
    let i = 0;
    if (lang === "other" && !st && LEADING.other.test(line)) { out.push(" ".repeat(n)); continue; }
    if (st?.block) {
      const e = line.indexOf("*/");
      if (e < 0) { out.push(" ".repeat(n)); continue; }
      blank(0, e + 2); i = e + 2; st = null;
    } else if (st) {
      const e = closeAt(line, 0, st.q);
      if (e < 0) { out.push(st.doc ? " ".repeat(n) : line); continue; }
      if (st.doc) blank(0, e + st.q.length);
      i = e + st.q.length; st = null;
    } else if (S.star && /^\s*\*/.test(line)) { out.push(" ".repeat(n)); continue; } // JSDoc continuation
    for (; i < n; i++) {
      const c = line[i];
      if (S.hash && c === "#" && (!S.yaml || i === 0 || /\s/.test(line[i - 1]))) { blank(i, n); break; }
      if (S.slash && c === "/" && line[i + 1] === "/" && line[i - 1] !== "\\") { blank(i, n); break; }
      if (S.block && c === "/" && line[i + 1] === "*" && line[i - 1] !== "\\") {
        const e = line.indexOf("*/", i + 2);
        if (e < 0) { blank(i, n); st = { block: 1 }; break; }
        blank(i, e + 2); i = e + 1; continue;
      }
      if (S.triple && (line.startsWith('"""', i) || line.startsWith("'''", i))) {
        // A docstring is a string statement: nothing but a prefix before it, and the previous
        // line does not leave an expression open (x = (, f(, [, ",", +).
        const q = line.slice(i, i + 3), doc = /^\s*[rRuUbBfF]{0,2}$/.test(line.slice(0, i)) && !/[([{,=+\\]\s*$/.test(prev);
        const e = closeAt(line, i + 3, q);
        if (e < 0) { if (doc) blank(i, n); st = { q, doc }; break; }
        if (doc) blank(i, e + 3);
        i = e + 2; continue;
      }
      if (S.q.includes(c)) {
        const e = closeAt(line, i + 1, c);
        if (e < 0) { if (c === "`") st = { q: c, doc: false }; break; }
        i = e;
      }
    }
    const m = ch.join("");
    out.push(m);
    if (m.trim()) prev = m;
  }
  return out;
}

// ---- literals --------------------------------------------------------------------------------
const KW = new Set(["return", "in", "of", "yield", "await", "and", "or", "not", "if", "elif", "while", "case", "when", "else", "then", "do", "is", "new", "throw", "typeof", "export", "default", "const", "let", "var", "val", "print", "echo", "assert", "lambda", "from", "import", "with", "as", "satisfies"]);
const BLOCK_WORD = new Set(["else", "try", "do", "finally", "switch", "select", "match", "loop", "unsafe", "get", "set", "init", "defer", "go", "begin", "ensure", "rescue"]);
const BLOCK_LINE = /^\s*(?:(?:export|public|private|protected|internal|static|abstract|final|async|override|open|sealed|data|pub(?:\([\w ]+\))?|default|inline|suspend|declare)\s+)*(?:if|for|foreach|while|switch|func|function|fn|fun|def|class|interface|struct|impl|trait|namespace|catch|unless|until|loop|module|object|record|type\s+\w+\s+(?:struct|interface)|else|try|do|using|lock|fixed|init|constructor|get|set|static|unsafe|extension|protocol|actor|mod)\b/;
// A key naming the model actually used: model, default_model, fallbacks, deployment_name, llm ...
export const PROT_KEY = k => /(?:model|models|modelid|modelname|deployment|deployments|deploymentname|deploymentid|engine|llm)$|^(?:default|fallback)/.test(k.replace(/[-_\s]/g, "").toLowerCase());
const RECORD_KEY = /^(?:id|key|value|slug|code|uid|ref|type|kind|identifier|name|label|display_?name|title|description|version|family|match|replacement|api_?model|model_?id)$/i;
const PREFIX_STR = /^[A-Za-z][\w.\/:]*-$/;
const ITER = new Set(["forEach", "map", "flatMap", "each", "for_each", "each_with_index", "iter"]);

// Returns Map(offset of a known ID's opening quote -> { cat, prefix, ownProt }).
// cat: the ID is a member of a list/dict/tuple/enum/union holding 3+ distinct known IDs, none of
// whose keys (nor its own key) names the model used. prefix: the literal also holds a "gpt-" style
// prefix, or is a startswith((...)) argument. ownProt: the ID's own object sits under a model key.
export function literals(lang, text, known) {
  const S = SYN[lang] ?? SYN.other, toks = [], lineFirst = [];
  let line = 0, first = true;
  for (let i = 0; i < text.length; ) {
    const c = text[i];
    if (c === "\n") { line++; first = true; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    const push = t => { t.ln = line; t.s ??= i; if (first) { lineFirst[line] = toks.length; first = false; } toks.push(t); };
    const q = S.triple && (text.startsWith('"""', i) || text.startsWith("'''", i)) ? text.slice(i, i + 3) : S.q.includes(c) ? c : null;
    if (q) {
      let e = closeAt(text, i + q.length, q);
      if (q.length === 1 && q !== "`") { const nl = text.indexOf("\n", i); if (nl >= 0 && (e < 0 || e > nl)) e = nl; } // one-line strings end at the line end
      if (e < 0) e = text.length;
      push({ t: "s", v: text.slice(i + q.length, e) });
      for (let k = i; k < e; k++) if (text[k] === "\n") line++;
      i = text[e] === "\n" ? e : e + q.length;
      continue;
    }
    const w = text.slice(i, i + 64).match(/^[\w$@]+/);
    if (w) {
      // r"..." f'...' b"..." string prefixes are part of the string, not a word before it
      if (/^(?:[rRbBuUfF]{1,2})$/.test(w[0]) && S.q.includes(text[i + w[0].length] ?? "")) { i += w[0].length; continue; }
      push({ t: "w", v: w[0] }); i += w[0].length; continue;
    }
    if ("([{".includes(c)) { push({ t: "o", v: c }); i++; continue; }
    if (")]}".includes(c)) { push({ t: "c", v: c }); i++; continue; }
    const op = text.slice(i, i + 3).match(/^(?:===|!==|=>|==|!=|::|:=|\|\||&&|\?\?|\?\.|->|<=|>=|[^\w\s])/)[0];
    push({ t: "p", v: op }); i += op.length;
  }

  // Python enum classes: members are NAME = "value" lines in the class body.
  const enumAt = new Map();
  if (lang === "py") {
    const ls = text.split("\n");
    for (let k = 0; k < ls.length; k++) {
      const m = ls[k].match(/^(\s*)class\s+\w+\s*\(([^)]*)\)\s*:/);
      if (!m || !/Enum\b/.test(m[2])) continue;
      const node = { kind: "enum", ids: new Set(), prot: false, member: false, parent: null, kids: [] };
      for (let j = k + 1; j < ls.length && (!ls[j].trim() || ls[j].match(/^\s*/)[0].length > m[1].length); j++) enumAt.set(j, node);
    }
  }

  const root = { kind: "root", ids: new Set(), kids: [] }, stack = [root], info = new Map(), strs = [];
  const P = k => toks[k - 1], isOp = (t, ...v) => t?.t === "p" && v.includes(t.v);
  const startsMember = t => !t || t.t === "o" || isOp(t, ",", ";");
  const keyed = k => { // token k is a value after `key:` / `key =` / `key =>`; returns the key or null
    const p = toks[k - 1], kk = toks[k - 2], box = stack.at(-1).kind;
    if (!isOp(p, ":", "=", "=>") || !kk || (kk.t !== "w" && kk.t !== "s")) return null;
    if (lang === "py" && box === "root" && enumAt.has(kk.ln) && isOp(p, "=")) return kk.v;
    // a variable name is not a key: `=` only names a key inside a call, tuple, dict or enum
    if (box === "root" || box === "block" ? !isOp(p, ":", "=>") : false) return null;
    return k >= 3 && startsMember(toks[k - 3]) ? kk.v : null;
  };
  const member = k => startsMember(P(k)) || isOp(P(k), "|") || keyed(k) != null;
  let union = null;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k], top = stack.at(-1), p = P(k), pp = toks[k - 2];
    if (t.t === "o") {
      let kind;
      if (lang === "json") kind = t.v === "[" ? "list" : "dict";
      else if (t.v === "[") kind = p?.t === "w" && p.v === "Literal" ? "list" : toks[k + 1]?.t === "c" && toks[k + 1].v === "]" ? "type" : p && ((p.t === "w" && !KW.has(p.v)) || p.t === "c" || p.t === "s") ? "index" : "list";
      else if (t.v === "(") kind = p && ((p.t === "w" && !KW.has(p.v)) || p.t === "c") ? "call" : "tuple";
      else if (lang === "py") kind = "dict";
      else if (lang === "rb" && p?.t === "w") kind = "block";
      else if (!p || (p.t === "c" && p.v !== "]") || isOp(p, "=>", ";", "->") || (p.t === "o" && p.v === "{")) kind = "block";
      else if (p.t === "w") kind = BLOCK_WORD.has(p.v) ? "block" : pp?.t === "c" && pp.v === "]" ? "dict" : /^\s*(?:export\s+)?(?:const\s+)?enum\b/.test(lineText(text, toks, lineFirst, t.ln)) ? "dict" : BLOCK_LINE.test(lineText(text, toks, lineFirst, t.ln)) ? "block" : "dict";
      else kind = "dict";
      const node = { kind, ids: new Set(), prot: false, prefix: false, parent: top, kids: [], key: keyed(k),
        member: member(k) || (p?.t === "w" && startsMember(pp) && kind === "call"), iterated: false };
      // a record built by a call inside a list: [ModelSpec(id=..), ...]
      if (kind === "call" && p?.t === "w" && startsMember(pp)) node.key = keyed(k - 1);
      if (kind === "tuple" && p?.t === "o" && p.v === "(" && pp?.t === "w" && /(?:[Ww]ith|[Pp]refix)$/.test(pp.v)) node.prefix = true;
      if ((kind === "list" || kind === "tuple") && p?.t === "w" && (p.v === "in" || p.v === "of") && toks[lineFirst[t.ln]]?.v === "for") node.iterated = true;
      if (node.key != null && PROT_KEY(String(node.key))) node.ownProt = true;
      top.kids.push(node); stack.push(node); union = null; continue;
    }
    if (t.t === "c") {
      if (stack.length > 1) { const n = stack.pop(); if (isOp(toks[k + 1], ".", "?.") && toks[k + 2]?.t === "w" && ITER.has(toks[k + 2].v)) n.iterated = true; }
      union = null; continue;
    }
    if (t.t === "w" && isOp(toks[k + 1], ":", "=", "=>") && startsMember(p)) { (top.keys ??= new Set()).add(t.v.replace(/[-_]/g, "").toLowerCase()); if (PROT_KEY(t.v)) top.prot = true; }
    if (t.t !== "s") { if (!isOp(t, "|")) union = null; continue; }
    // string token
    const isKey = isOp(toks[k + 1], ":", "=>") && startsMember(p);
    if (isKey) (top.keys ??= new Set()).add(t.v.replace(/[-_]/g, "").toLowerCase());
    if (isKey && PROT_KEY(t.v)) top.prot = true;
    let box = top, mem = member(k);
    if (lang === "py" && top === root && enumAt.has(t.ln) && isOp(p, "=") && pp?.t === "w") { box = enumAt.get(t.ln); mem = true; if (!root.kids.includes(box)) root.kids.push(box), box.parent = root; }
    // TS / Python type unions: "a" | "b" | "c"
    if (isOp(p, "|") || isOp(toks[k + 1], "|")) {
      if (!(isOp(p, "|") && union)) { union = { kind: "union", ids: new Set(), prot: false, member: false, parent: top, kids: [] }; top.kids.push(union); }
      box = union; mem = true;
    } else union = null;
    if (mem && /^[!-~]{1,80}$/.test(t.v)) {
      if (known(t.v)) box.ids.add(t.v);
      if (PREFIX_STR.test(t.v)) box.prefix = true;
    }
    // An alias map entry (sonnet: "claude-...", "latest-smart": "o3", 'gpt-4o-mini': 'gpt-4o-mini-2024-07-18')
    // resolves a short name to the model that is sent: never a catalogue. Display labels
    // ("Claude 3 Haiku") and record fields (id:, key:) are not aliases.
    const kk = isOp(p, ":", "=>") && box === top && top.kind === "dict" ? keyed(k) : null;
    const alias = kk != null && /^[A-Za-z_][\w.:@\/-]*$/.test(kk) && !RECORD_KEY.test(kk);
    if (known(t.v)) strs.push({ t, box, mem, alias });
  }
  // Deep sets: a literal's IDs include those of literals (and record calls) nested as its members.
  const deep = n => {
    n.dIds = new Set(n.ids); n.dProt = !!n.prot;
    for (const c of n.kids) { deep(c); if (c.member && c.kind !== "block") { c.dIds.forEach(x => n.dIds.add(x)); n.dProt ||= c.dProt || !!c.ownProt; } }
  };
  deep(root);
  const LIT = new Set(["list", "dict", "tuple", "union", "enum"]);
  const qualifies = n => LIT.has(n.kind) && n.dIds.size >= 3 && !n.dProt && !n.ownProt && !n.iterated;
  for (const { t, box, mem, alias } of strs) {
    let cat = false;
    if (mem && !alias) for (let n = box; n && n.kind !== "root"; n = n.parent) {
      if (n.iterated) break;
      if (qualifies(n)) { cat = true; break; }
      if (!n.member || !(LIT.has(n.kind) || n.kind === "call")) break;
    }
    // labelled: the object has its own display field, so its `name` is the API ID, not a label
    info.set(t.s, { cat, prefix: mem && !!box.prefix, ownProt: !!box.ownProt, labelled: !!box.keys && ["displayname", "label", "title"].some(x => box.keys.has(x)) });
  }
  return info;
}
// The source line holding the first token of line ln (a statement's own line for block checks).
const lineText = (text, toks, lineFirst, ln) => { const o = toks[lineFirst[ln]]?.s ?? 0, s = text.lastIndexOf("\n", o - 1) + 1, e = text.indexOf("\n", o); return text.slice(s, e < 0 ? undefined : e); };
