// node test_npm.mjs : package.json end-of-life checks (dates relative to 5 Dec 2026 data).
import assert from "node:assert";
import { checkLine } from "./checks.js";
const ids = (line, path = "package.json") => checkLine(path, line, line).map(h => h.id);
assert.deepStrictEqual(ids(`    "@angular/core": "^20.1.0",`), ["Angular 20"]);        // EOL 2026-11-28
assert.deepStrictEqual(ids(`    "@angular/core": "^21.0.0",`), []);                   // supported to 2027-06
assert.deepStrictEqual(ids(`    "vue": "^2.7.16",`), ["Vue 2.7"]);                      // caret -> newest 2.x cycle
assert.deepStrictEqual(ids(`    "tailwindcss": "~4.1.3",`), ["Tailwind CSS 4.1"]);      // tilde pins the minor
assert.deepStrictEqual(ids(`    "tailwindcss": "^4.1.3",`), []);                      // caret floats to current 4.x
assert.deepStrictEqual(ids(`    "next": ">=14",`), []);                               // open range: no cycle
assert.deepStrictEqual(ids(`    "react": "^19.2.8",`), []);                           // not tracked (no published EOL)
assert.deepStrictEqual(ids(`    "@angular/core": "^20.1.0",`, "package-lock.json"), []);
assert.strictEqual(checkLine("package.json", `"@angular/core": "^20.1.0"`, "")[0].category, "Packages");
console.log("npm checks ok");
