// Deadline search: every tracked item is findable by the ways people type it.
import assert from "node:assert";
import { rows, search } from "./rows.js";
import { DATA } from "./checks-data.js";
const top = q => search(rows, q)[0]?.what;
let eol = 0; for (const c of Object.values(DATA.eol)) eol += c.length;
assert.equal(rows.filter(r => ["Runtimes", "Packages"].includes(r.cat) && r.source.startsWith("https://endoflife.date/")).length, eol, "every runtime/package cycle is listed, old ones too");
assert.equal(top("gpt5"), "gpt-5");
assert.equal(top("node 14"), "nodejs14.x");
assert.ok(search(rows, "node16").some(r => r.what === "Node.js 16"));
assert.equal(top("py3.8"), "Python 3.8");
assert.equal(top("golang 1.20"), "Go 1.20");
assert.equal(top("@angular/core 20"), "Angular 20");
assert.equal(top("next 13"), "Next.js 13");
assert.ok(search(rows, "december 2026").length > 0);
assert.equal(search(rows, "zzz-not-tracked").length, 0);
assert.equal(search(rows, "  ").length, rows.length);
console.log("search ok", rows.length, "rows");
