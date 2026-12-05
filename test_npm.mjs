// node test_npm.mjs : package.json end-of-life checks (dates relative to 5 Dec 2026 data).
import assert from "node:assert";
import { checkLine } from "./checks.js";
const ids = (line, path = "package.json") => checkLine(path, line, line).map(h => h.id);
assert.deepStrictEqual(ids(`    "next": "^14.2.3",`), ["Next.js 14"]);                 // EOL 2025-10-26
assert.deepStrictEqual(ids(`    "next": "^16.0.0",`), []);                            // supported to 2027-10
assert.deepStrictEqual(ids(`    "vue": "^2.7.16",`), ["Vue 2.7"]);                      // caret -> newest 2.x cycle
assert.deepStrictEqual(ids(`    "tailwindcss": "~4.1.3",`), ["Tailwind CSS 4.1"]);      // tilde pins the minor
assert.deepStrictEqual(ids(`    "tailwindcss": "^4.1.3",`), []);                      // caret floats to current 4.x
assert.deepStrictEqual(ids(`    "next": ">=14",`), []);                               // open range: no cycle
assert.deepStrictEqual(ids(`    "react": "^19.2.8",`), []);                           // not tracked (no published EOL)
assert.deepStrictEqual(ids(`    "next": "^14.2.3",`, "package-lock.json"), []);
assert.strictEqual(checkLine("package.json", `"next": "^14.2.3"`, "")[0].category, "Packages");
// Angular is checked once, by the framework check (checks-more.js), not twice.
const pkg = `{
  "dependencies": {
    "@angular/core": "^20.1.0"
  }
}`;
const ang = checkLine("package.json", `    "@angular/core": "^20.1.0"`, pkg).filter(h => /Angular/.test(h.id));
assert.strictEqual(ang.length, 1, JSON.stringify(ang.map(h => h.id)));
console.log("npm checks ok");
