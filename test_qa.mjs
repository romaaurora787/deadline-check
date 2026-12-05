// Run: node test_qa.mjs — QA fixes: parseRepo, plural "1 day", version + cache-key consistency.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { parseRepo, describe } from "./rules.js";
import { checkLine } from "./checks.js";
import { DATA } from "./checks-data.js?v=1205qa"; // same module instance checks.js uses

// --- parseRepo --------------------------------------------------------------
const ok = (s, r) => assert.deepEqual(parseRepo(s), { repo: r }, s);
const bad = (s, e) => assert.equal(parseRepo(s).error, e, s);

ok("owner/repo", "owner/repo");
ok("  owner/repo  ", "owner/repo");
ok("https://github.com/owner/repo", "owner/repo");
ok("http://github.com/owner/repo", "owner/repo");
ok("www.github.com/owner/repo", "owner/repo");
ok("github.com/owner/repo/", "owner/repo");
ok("github.com/owner/repo.git", "owner/repo");
ok("github.com/owner/repo.GIT", "owner/repo");
ok("github.com/owner/repo/tree/main/src/lib", "owner/repo");
ok("https://github.com/owner/repo/blob/main/a.py", "owner/repo");
ok("https://github.com/owner/repo/pull/1", "owner/repo");
ok("github.com/owner/repo?tab=readme", "owner/repo");
ok("github.com/owner/repo#readme", "owner/repo");
ok("git@github.com:owner/repo.git", "owner/repo");
ok("ssh://git@github.com/owner/repo", "owner/repo");
ok("git://github.com/owner/repo", "owner/repo");
ok("git+https://github.com/owner/repo", "owner/repo");
ok("raw.githubusercontent.com/owner/repo/main/file.py", "owner/repo");
ok("api.github.com/repos/owner/repo", "owner/repo");
ok("https://api.github.com/repos/owner/repo/contents", "owner/repo");
ok("<https://github.com/o/r>", "o/r");
ok("(github.com/o/r)", "o/r");
ok('"github.com/o/r"', "o/r");
ok("`github.com/o/r`", "o/r");
ok("MiXeD/Case.Repo", "MiXeD/Case.Repo"); // case preserved
ok("o-r_owner/r.e-p_o", "o-r_owner/r.e-p_o");

bad("", "invalid");
bad("   ", "invalid");
bad("hello world", "invalid");
bad("github.com", "invalid");
bad("github.com/", "invalid");
bad("o/..", "invalid");
bad("o/.", "invalid");
bad("gitlab.com/o/r", "other-host");
bad("https://gitlab.com/o/r", "other-host");
bad("bitbucket.org/o/r", "other-host");
bad("gist.github.com/o/abc123", "other-host");
bad("codeberg.org/o/r", "other-host");
bad("dev.azure.com/o/r", "other-host");
bad("git.sr.ht/~o/r", "other-host");
bad("github.com/someowner", "account");
bad("https://github.com/someowner", "account");
bad("github.com/orgs/someorg", "account");
bad("github.com/users/someuser", "account");
bad("github.com/settings", "invalid");
bad("github.com/settings/profile", "invalid");
bad("github.com/explore", "invalid");
bad("github.com/trending/js", "invalid");
assert.equal(parseRepo("github.com/orgs/someorg").owner, "someorg");
assert.equal(parseRepo("github.com/someowner").owner, "someowner");
console.log("parseRepo ok");

// --- "(1 day)" plural -------------------------------------------------------
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
assert.match(describe({ provider: "X", id: "m", date: tomorrow, effect: "fails", replacement: "m2" }), /\(1 day\)/);
assert.match(describe({ provider: "X", id: "m", date: tomorrow, effect: "reroutes", replacement: "m2" }), /\(1 day\)/);

// checks.js messages (Date.now-based): inject a cycle ending tomorrow and an API version ending tomorrow.
DATA.eol.python.push(["3.98", tomorrow]);
DATA.cycles.python = DATA.cycles.python ?? [];
const eolMsg = checkLine(".python-version", "3.98.7", "3.98.7")[0]?.message;
assert.match(eolMsg ?? "", /\(1 day\)/, eolMsg);
DATA.apis.push({ api: "TestAPI", pattern: "testapi_(\\w+)", versions: [{ version: "v9", until: tomorrow, replacement: "v10", source: "https://x.test" }] });
const apiMsg = checkLine("a.py", 'url = "testapi_v9"', "a")[0]?.message;
assert.match(apiMsg ?? "", /\(1 day\)/, apiMsg);
console.log("1-day plural ok");

// --- version strings + cache keys --------------------------------------------
let vTotal = 0;
for (const f of readdirSync(".").filter(f => /\.(html|js|mjs)$/.test(f))) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/\?v=([\w]+)/g)) { vTotal++; assert.equal(m[1], "1205qa", `${f}: ${m[0]}`); }
  if (f !== "index.html" && f !== "test_qa.mjs") assert.ok(!src.includes("scan2:"), `${f} mentions scan2:`);
}
assert.ok(vTotal >= 10, `only ${vTotal} ?v= found`);
console.log("versions ok");
