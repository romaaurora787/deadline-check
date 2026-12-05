#!/usr/bin/env bash
# Self-heal step of action.yml: run repair.mjs on the checked-out repo, commit what it fixed to the
# branch specfaro/self-heal and open (or update) one draft pull request against the default branch.
# Never fails the job: model, push and PR errors are written to the step summary instead.
# Env: INPUT_FIX (none|safe|ai), INPUT_MODEL_KEY, INPUT_MODEL, INPUT_MODEL_URL, INPUT_MAX_REPAIRS, WORKSPACE,
#      GH_TOKEN, GH_REPO, DEFAULT_BRANCH, GITHUB_REF_NAME, GITHUB_STEP_SUMMARY; GH overrides the gh binary (tests).
set -u
KEY=${INPUT_MODEL_KEY-}
unset INPUT_MODEL_KEY # KEY is not exported: only repair.mjs gets it, never git or gh
if [ -n "$KEY" ]; then echo "::add-mask::$KEY"; fi

HERE=$(cd "$(dirname "$0")" && pwd)
GH=${GH:-gh}
BRANCH=specfaro/self-heal
NAME="specfaro-self-heal[bot]"
EMAIL="specfaro-self-heal[bot]@users.noreply.github.com"
SUMMARY=${GITHUB_STEP_SUMMARY:-/dev/null}
say() { printf '%s\n' "$@" | tee -a "$SUMMARY"; } # one line per argument
git_() { git -c core.hooksPath=/dev/null -c user.name="$NAME" -c user.email="$EMAIL" "$@"; }

MODE=${INPUT_FIX:-none}
case "$MODE" in
  none) exit 0 ;;
  safe|ai) ;;
  *) say "Specfaro self-heal: unknown \`fix: $MODE\` (use none, safe or ai), skipped."; exit 0 ;;
esac
say "## Specfaro self-heal" ""
if [ "$MODE" = ai ] && [ -z "$KEY" ]; then
  say "No \`model-key\` was set, so this run fell back to \`fix: safe\` (retired model IDs only, no AI)." ""
  MODE=safe
fi
cd "${WORKSPACE:-.}" || { say "Workspace not found, skipped."; exit 0; }

BASE=${DEFAULT_BRANCH:-}
[ -n "$BASE" ] || BASE=$("$GH" repo view --json defaultBranchRef --jq .defaultBranchRef.name 2>/dev/null)
if [ -z "$BASE" ]; then say "Could not read the default branch, skipped."; exit 0; fi
if [ -n "${GITHUB_REF_NAME:-}" ] && [ "$GITHUB_REF_NAME" != "$BASE" ]; then
  say "Self-heal only runs on the default branch \`$BASE\` (this run is on \`$GITHUB_REF_NAME\`), skipped."; exit 0
fi

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
ARGS=("$PWD" --body "$TMP/body.md" --json "$TMP/result.json")
[ "$MODE" = safe ] && ARGS+=(--safe)
if ! env -u GH_TOKEN -u GITHUB_TOKEN DEEPSEEK_API_KEY="$KEY" SPECFARO_MODEL="${INPUT_MODEL:-deepseek-v4-pro}" \
    SPECFARO_MODEL_URL="${INPUT_MODEL_URL:-https://api.deepseek.com/chat/completions}" SPECFARO_MAX_REPAIRS="${INPUT_MAX_REPAIRS:-12}" \
    node "$HERE/repair.mjs" "${ARGS[@]}" > /dev/null 2> "$TMP/err"; then
  say "The fixer stopped with an error, so no pull request was opened:" '```' "$(tail -n 5 "$TMP/err")" '```'
  exit 0
fi

# One line per fix (FIX<TAB>path) and per model error (ERR<TAB>reason).
node -e '
const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
for (const f of [...r.changes, ...r.ai]) console.log("FIX\t" + f.path);
for (const f of r.failed) if (/^model call failed|^repair failed/.test(f.reason)) console.log("ERR\t" + f.path + ": " + f.reason);
' "$TMP/result.json" > "$TMP/list"
ERRS=$(sed -n 's/^ERR\t//p' "$TMP/list")
if [ -n "$ERRS" ]; then
  say "The model could not be used for some findings; they are listed under Needs a human:" "" "$(printf '%s\n' "$ERRS" | sed 's/^/- /')" ""
fi

ORIG=$(git symbolic-ref -q --short HEAD || git rev-parse HEAD)
git_ checkout -q -B "$BRANCH"
N=0
WF=()
while IFS= read -r p; do
  git ls-files --error-unmatch -- "$p" > /dev/null 2>&1 || continue # never add files the repo does not track
  case "$p" in
    .github/workflows/*) [[ " ${WF[*]} " == *" $p "* ]] || WF+=("$p") ;;
    *) git add -- "$p" && N=$((N + 1)) ;;
  esac
done < <(sed -n 's/^FIX\t//p' "$TMP/list")

# The workflow token may not push workflow files, so their verified edits go in the PR body as a diff.
if [ ${#WF[@]} -gt 0 ]; then
  { printf '\n### Not committed: workflow files\n\nGitHub does not let the workflow token change `.github/workflows/`, so apply these verified edits by hand:\n\n<details><summary>%s</summary>\n\n~~~diff\n' "${WF[*]}"
    git diff -- "${WF[@]}"
    printf '~~~\n</details>\n'; } >> "$TMP/body.md"
  git checkout -q -- "${WF[@]}"
fi
restore() { git_ checkout -q "$ORIG"; }

if git diff --cached --quiet; then
  if [ ${#WF[@]} -gt 0 ]; then cat "$TMP/body.md" >> "$SUMMARY"; else say "Nothing to fix."; fi
  restore; exit 0
fi

TITLE="Specfaro self-heal: fix $N deadline(s)"
git_ commit -q --no-verify -m "$TITLE" -m "Opened by the deadline-check Action. Every change passed a rescan; see the pull request for details."
cat "$TMP/body.md" >> "$SUMMARY"
if ! git push -q --force origin "HEAD:refs/heads/$BRANCH" 2> "$TMP/push.err"; then
  say "" "**Could not push \`$BRANCH\`:** $(tail -n 1 "$TMP/push.err")" \
    "The calling workflow needs \`permissions: contents: write\`, and actions/checkout must keep its default \`persist-credentials: true\`."
  restore; exit 0
fi
PR=$("$GH" pr list --head "$BRANCH" --state open --json number --jq '.[0].number // empty' 2> /dev/null)
if [ -n "$PR" ]; then
  OUT=$("$GH" pr edit "$PR" --title "$TITLE" --body-file "$TMP/body.md" 2>&1) && say "" "Updated pull request #$PR."
else
  OUT=$("$GH" pr create --draft --base "$BASE" --head "$BRANCH" --title "$TITLE" --body-file "$TMP/body.md" 2>&1) && say "" "Opened draft pull request: $OUT"
fi || say "" "**Pushed \`$BRANCH\` but could not open or update the pull request:** $(printf '%s\n' "$OUT" | tail -n 1)" \
  "The calling workflow needs \`permissions: pull-requests: write\`; in an organisation, also enable Settings > Actions > General > \"Allow GitHub Actions to create and approve pull requests\"."
restore
exit 0
