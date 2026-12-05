// node test_heal.mjs — heal.sh end to end with no GitHub and no network: the "origin" is a local
// bare repo, gh is a logging bash stub, and the AI model is a mock HTTP server on 127.0.0.1.
// Everything temporary lives under .tmp-heal/ (gitignored); no real tokens are ever touched.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";

const ROOT = dirname(fileURLToPath(import.meta.url));
const TMP = join(ROOT, ".tmp-heal");
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
process.on("exit", () => rmSync(TMP, { recursive: true, force: true }));

const BASH = process.env.HEAL_BASH
  || (process.platform === "win32" && existsSync("C:/Program Files/Git/bin/bash.exe")
    ? "C:/Program Files/Git/bin/bash.exe" : "bash");
const KEY = "sk-FAKE-TEST-ONLY", GHTOK = "ghs-FAKE-TEST-ONLY";

// --- fake gh: one JSON line per call in $FAKE_GH_LOG, canned answers for the commands heal.sh uses
const BIN = join(TMP, "bin"); mkdirSync(BIN, { recursive: true });
const GH = join(BIN, "gh");
writeFileSync(GH, `#!/usr/bin/env bash
node -e '
const fs = require("node:fs"), a = process.argv.slice(1);
const r = { args: a };
const i = a.indexOf("--body-file");
if (i >= 0) r.body = fs.readFileSync(a[i + 1], "utf8");
fs.appendFileSync(process.env.FAKE_GH_LOG, JSON.stringify(r) + "\\n");
' "$@"
case "$1 $2" in
  "pr list") printf '%s\\n' "\${FAKE_GH_EXISTING:-}" ;;
  "pr create") echo "https://example.invalid/pull/42" ;;
  "repo view") echo main ;;
esac
exit 0
`);
spawnSync(BASH, ["-c", `chmod +x "$1"`, "_", GH]);

// --- git helpers: work repo commits use a throwaway identity, hooks off
function git(cwd, ...args) {
  const r = spawnSync("git", ["-c", "core.hooksPath=/dev/null", "-c", "user.name=t", "-c", "user.email=t@t", ...args],
    { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} failed: ${r.stderr || r.stdout}`);
  return (r.stdout || "").trim();
}
const ogit = (repo, ...args) => git(repo.origin, ...args); // inside the bare origin

function makeRepo(name, files) {
  const base = mkdtempSync(join(TMP, name + "-"));
  const slash = p => p.replace(/\\/g, "/"); // bash-friendly paths on Windows
  const work = slash(join(base, "work")), origin = slash(join(base, "origin.git")), tmp = slash(join(base, "tmp"));
  mkdirSync(work, { recursive: true }); mkdirSync(tmp, { recursive: true });
  git(work, "init", "-b", "main", ".");
  for (const [p, text] of Object.entries(files)) {
    const f = join(work, p);
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, text);
  }
  git(work, "add", "-A");
  git(work, "commit", "--no-verify", "-m", "init");
  git(base, "init", "--bare", "origin.git");
  git(work, "remote", "add", "origin", origin);
  git(work, "push", "-u", "origin", "main");
  return { base, work, origin, tmp };
}

const FIXTURES = {
  "app.py": 'r = client.chat.completions.create(model="gpt-5", messages=[])\n',
  "assistants.py": 'from openai import OpenAI\nclient = OpenAI()\na = client.beta.assistants.create(model="gpt-4.1", name="x")\n',
  "Dockerfile": "FROM python:3.8-slim\n",
  ".github/workflows/ci.yml":
    "name: ci\non: push\njobs:\n  t:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/upload-artifact@v3\n        with:\n          name: a\n          path: b\n",
};
// Verified against the rules: each edit removes the finding and adds no new deadline.
const REPLIES = {
  "assistants.py": { edits: [{ find: 'a = client.beta.assistants.create(model="gpt-4.1", name="x")', replace: 'a = client.responses.create(model="gpt-4.1", input="x")' }], summary: "Move off the removed Assistants API" },
  "Dockerfile": { edits: [{ find: "FROM python:3.8-slim", replace: "FROM python:3.13-slim" }], summary: "Python 3.8 -> 3.13" },
  ".github/workflows/ci.yml": { edits: [{ find: "actions/upload-artifact@v3", replace: "actions/upload-artifact@v4" }], summary: "upload-artifact v3 -> v4" },
};

// One mock model per test run; replies are picked by the "File:" line of the user message.
function mockModel(failFiles = new Set()) {
  const seen = [];
  const server = createServer((req, res) => {
    let b = ""; req.on("data", d => b += d).on("end", () => {
      const file = JSON.parse(b).messages[1].content.match(/^File: (.+)$/m)[1];
      seen.push({ file, auth: req.headers.authorization });
      if (failFiles.has(file)) { res.statusCode = 500; res.end("boom"); return; }
      res.end(JSON.stringify({
        choices: [{ message: { content: JSON.stringify(REPLIES[file]) } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      }));
    });
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1",
    () => resolve({ server, seen, url: `http://127.0.0.1:${server.address().port}/chat/completions` })));
}

// Spawn heal.sh with Action-style env; real token names are deleted, fakes substituted.
async function heal(repo, { fix = "ai", key = KEY, url = "", existing = "" } = {}) {
  const log = join(repo.base, "gh.log"), summary = join(repo.base, "summary.md");
  writeFileSync(log, ""); writeFileSync(summary, "");
  const env = { ...process.env };
  delete env.GH_TOKEN; delete env.GITHUB_TOKEN; delete env.DEEPSEEK_API_KEY;
  const pathKey = Object.keys(env).find(k => k.toLowerCase() === "path") || "PATH";
  Object.assign(env, {
    INPUT_FIX: fix, INPUT_MODEL_KEY: key, INPUT_MODEL: "deepseek-v4-pro", INPUT_MODEL_URL: url,
    INPUT_MAX_REPAIRS: "12", WORKSPACE: repo.work, DEFAULT_BRANCH: "main", GITHUB_REF_NAME: "main",
    GITHUB_STEP_SUMMARY: summary, GH, GH_TOKEN: GHTOK, GH_REPO: "octo/repo",
    FAKE_GH_LOG: log, FAKE_GH_EXISTING: existing,
    TMPDIR: repo.tmp, TMP: repo.tmp, TEMP: repo.tmp,
  });
  env[pathKey] = BIN + delimiter + env[pathKey];
  // Async spawn: the mock model lives in this process, so the event loop must keep running.
  const child = spawn(BASH, [join(ROOT, "heal.sh")], { cwd: repo.work, env });
  let out = "";
  child.stdout.on("data", d => out += d); child.stderr.on("data", d => out += d);
  const timer = setTimeout(() => child.kill(), 180_000);
  const status = await new Promise(resolve => child.on("close", resolve));
  clearTimeout(timer);
  const calls = readFileSync(log, "utf8").split("\n").filter(Boolean).map(JSON.parse);
  return { status, out, calls, summary: readFileSync(summary, "utf8"), log: readFileSync(log, "utf8") };
}

const prCalls = (h, verb) => h.calls.filter(c => c.args[0] === "pr" && c.args[1] === verb);
const branchFiles = repo => ogit(repo, "diff", "--name-only", "main..specfaro/self-heal").split("\n").filter(Boolean).sort();
const hasBranch = repo => { try { ogit(repo, "rev-parse", "--verify", "-q", "specfaro/self-heal"); return true; } catch { return false; } };
const cleanMain = repo => {
  assert.equal(git(repo.work, "branch", "--show-current"), "main", "work repo back on main");
  assert.equal(git(repo.work, "status", "--porcelain"), "", "work repo clean");
};

// --- cases 1+2: fix=ai, full pass, then a second run that updates the existing PR ----------------
const repo1 = makeRepo("full", FIXTURES);
const m1 = await mockModel();
const r1 = await heal(repo1, { url: m1.url });
assert.equal(r1.status, 0, r1.out);
assert.ok(hasBranch(repo1), "specfaro/self-heal pushed to origin");
assert.deepEqual(branchFiles(repo1), ["Dockerfile", "app.py", "assistants.py"], "commit has the three fixes, not the workflow file\n" + r1.summary);
assert.equal(ogit(repo1, "log", "-1", "--format=%an <%ae>", "specfaro/self-heal"),
  "specfaro-self-heal[bot] <specfaro-self-heal[bot]@users.noreply.github.com>");
const creates = prCalls(r1, "create");
assert.equal(creates.length, 1, "one pr create");
assert.equal(creates[0].args.at(-2), "--body-file");
assert.deepEqual(creates[0].args.slice(0, -2),
  ["pr", "create", "--draft", "--base", "main", "--head", "specfaro/self-heal",
    "--title", "Specfaro self-heal: fix 3 deadline(s)"], "pr create argv");
assert.match(creates[0].body, /### AI repairs, verified/);
assert.match(creates[0].body, /### Not committed: workflow files/);
assert.match(creates[0].body, /actions\/upload-artifact@v4/, "workflow diff in the body");
assert.ok(r1.summary.includes("### Not committed: workflow files"), "summary carries the body");
cleanMain(repo1);
assert.equal(m1.seen.length, 3, "one model call per remaining file");
assert.ok(m1.seen.every(s => s.auth === `Bearer ${KEY}`), "model got the key");
assert.ok(r1.out.split("\n").filter(l => l === `::add-mask::${KEY}`).length === 1, "mask line printed once");

const m2 = await mockModel();
const r2 = await heal(repo1, { url: m2.url, existing: "7" });
assert.equal(r2.status, 0, r2.out);
assert.equal(prCalls(r2, "create").length, 0, "no second pr create");
const edits = prCalls(r2, "edit");
assert.equal(edits.length, 1, "one pr edit");
assert.deepEqual(edits[0].args.slice(0, 3), ["pr", "edit", "7"]);
assert.ok(edits[0].args.includes("--body-file") && edits[0].args.includes("--title"));
assert.equal(ogit(repo1, "rev-list", "--count", "main..specfaro/self-heal"), "1", "branch force-updated to one commit");
m2.server.close();

// --- case 3: fix=safe, no model at all -----------------------------------------------------------
const repo3 = makeRepo("safe", FIXTURES);
const m3 = await mockModel();
const r3 = await heal(repo3, { fix: "safe", url: m3.url });
assert.equal(r3.status, 0, r3.out);
assert.equal(m3.seen.length, 0, "no model calls in safe mode");
assert.deepEqual(branchFiles(repo3), ["app.py"], "only the deterministic model-ID swap");
assert.equal(prCalls(r3, "create").length, 1);
m3.server.close();

// --- case 4: fix=ai without a key falls back to safe ---------------------------------------------
const repo4 = makeRepo("nokey", FIXTURES);
const m4 = await mockModel();
const r4 = await heal(repo4, { fix: "ai", key: "", url: m4.url });
assert.equal(r4.status, 0, r4.out);
assert.equal(m4.seen.length, 0, "no key, no model calls");
assert.match(r4.summary, /fell back to `fix: safe`/);
assert.deepEqual(branchFiles(repo4), ["app.py"]);
assert.equal(prCalls(r4, "create").length, 1);
m4.server.close();

// --- case 5: a 500 on one file does not stop the others -------------------------------------------
const repo5 = makeRepo("fail", FIXTURES);
const m5 = await mockModel(new Set(["assistants.py"]));
const r5 = await heal(repo5, { url: m5.url });
assert.equal(r5.status, 0, r5.out);
assert.equal(prCalls(r5, "create").length, 1, "PR still opened");
assert.deepEqual(branchFiles(repo5), ["Dockerfile", "app.py"], "other fixes still committed");
assert.match(r5.summary, /model call failed: model HTTP 500/);
assert.match(prCalls(r5, "create")[0].body, /model call failed: model HTTP 500/);
m5.server.close();

// --- case 6: nothing to fix ----------------------------------------------------------------------
const repo6 = makeRepo("clean", { "hello.py": 'print("hi")\n' });
const m6 = await mockModel();
const r6 = await heal(repo6, { url: m6.url });
assert.equal(r6.status, 0, r6.out);
assert.match(r6.summary, /Nothing to fix\./);
assert.equal(r6.calls.length, 0, "gh never called");
assert.ok(!hasBranch(repo6), "no self-heal branch pushed");
m6.server.close();

// --- case 8: fix=none and an unknown value ---------------------------------------------------------
const r8a = await heal(repo6, { fix: "none" });
assert.equal(r8a.status, 0);
assert.equal(r8a.calls.length, 0);
assert.equal(r8a.summary, "", "none writes nothing");
const r8b = await heal(repo6, { fix: "yolo" });
assert.equal(r8b.status, 0);
assert.match(r8b.summary, /unknown `fix: yolo`/);
assert.equal(r8b.calls.length, 0);
assert.ok(!hasBranch(repo6));

// --- case 7: no secret ever leaks into logs, summary, bodies, git history or output ---------------
for (const [repo, run] of [[repo1, r1], [repo1, r2], [repo3, r3], [repo4, r4], [repo5, r5]]) {
  const clean = run.out.split("\n").filter(l => l !== `::add-mask::${KEY}`).join("\n");
  const blob = [run.summary, run.log, clean,
    git(repo.work, "log", "-p", "--all"), ogit(repo, "log", "-p", "--all")].join("\n");
  assert.ok(!blob.includes(KEY), `key leaked in ${repo.base}`);
  assert.ok(!blob.includes(GHTOK), `gh token leaked in ${repo.base}`);
}
for (const r of [r1, r2, r5]) assert.ok(r.out.includes(`::add-mask::${KEY}`), "mask line present in ai runs");

m1.server.close();
console.log("heal ok");
