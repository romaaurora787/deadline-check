# Self-heal PRs: test results

Date: 2026-12-05. Windows 11, Git Bash (Git 2.55), Node v24.16.0, Python 3.14, PyYAML installed.
No network, no real credentials: model = local mock on 127.0.0.1, `gh` = logging bash stub (heal.sh is
pointed at it via `GH=`), git "origin" = a local bare repo. All temp files under `.tmp-heal/` (gitignored, removed after).

| Test | Result | Notes |
|---|---|---|
| node test_rules.mjs | PASS | precision rules ok |
| node test_fix.mjs | PASS | fix ok |
| node test_npm.mjs | PASS | npm checks ok |
| node test_search.mjs | PASS | search ok 988 rows |
| node test_more.mjs | PASS | more jdks ok |
| node test_repair.mjs | PASS | repair ok |
| node test_qa.mjs | PASS | versions ok |
| node test_heal.mjs | PASS | heal ok (all cases below) |
| heal 1: fix: ai, no PR | PASS | branch `specfaro/self-heal` on origin changes app.py (model-ID swap), assistants.py, Dockerfile (AI); ci.yml not committed, its diff is in the body; author `specfaro-self-heal[bot]`; `gh pr create --draft --base main --head specfaro/self-heal --title "Specfaro self-heal: fix 3 deadline(s)" --body-file` once; summary has the body; work repo back on main, clean; 3 model calls with the fake key |
| heal 2: existing PR | PASS | `gh pr edit 7 --title … --body-file`, no create; branch force-updated, still 1 commit ahead |
| heal 3: fix: safe | PASS | 0 model calls; commit = app.py only |
| heal 4: fix: ai, no key | PASS | 0 model calls; summary says it fell back to `fix: safe`; PR for app.py |
| heal 5: model 500 on one file | PASS | exit 0; PR still opened with app.py + Dockerfile; "model call failed: model HTTP 500" in summary and PR body |
| heal 6: nothing to fix | PASS | "Nothing to fix."; 0 gh calls; no branch pushed |
| heal 7: key never leaks | PASS | `sk-FAKE-TEST-ONLY` and the fake GH token absent from summary, PR bodies, gh argument log, `git log -p --all` (work + origin), stdout/stderr (only the `::add-mask::` line, which the runner consumes) |
| heal 8: fix: none / unknown | PASS | none: no output, no gh; `fix: yolo`: "unknown" in summary, no gh |
| action.yml parses (PyYAML) | PASS | |
| every `inputs.*` declared | PASS | fail-on, fix, max-repairs, model, model-key, model-url |
| bash -n heal.sh | PASS | |
| shellcheck | NOT RUN | not installed on this machine |
| index.html inline scripts parse | PASS | `new Function` over both script blocks |

Bug found by test_heal and fixed: when a finding was already under "Needs a human" (manual breaks such
as the Assistants API), a model error for it was dropped from the PR body. repair.mjs now keeps the reason.
