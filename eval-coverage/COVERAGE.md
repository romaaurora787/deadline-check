# Detection coverage: what feat/coverage adds

Sat 5 Dec 2026. Branch `feat/coverage` (worktree `specfaro-scan-coverage`), base `f8ea5bd`. All 10 families shipped. Nothing was pushed.

All new detection is in **`checks-more.js`**. `checks.js` changes by 4 lines: an import, `...MORE_FILES` in `CHECK_FILES`, a `moreHits(path, line, text, eolHit)` call in `checkLine`, and a `mergeCoverage([...])` wrapper in `coverage()`. `rules.js` is unchanged. New rules skip comment lines (`#`, `//`, `<!--`, `/*`, ` * `). Rules inherited from `checks.js`/`fieldHits` (runner labels, Google Maps) don't skip comments, because that belongs to fix/precision; the Maps patterns guard against comment lines in the regex itself.

**Tiers:** every new EOL / end-of-support finding uses the existing `eol` tier (warning) and fires only if its date has passed or is within 183 days, the same window the runtime checks use. Only two families use `breaks`, both hard shutdowns that match existing behaviour: retired runner labels (jobs never start) and the Google Maps features Google made unavailable. Kubernetes removed apiVersions also warn, because self-hosted clusters older than the removal version still serve them.

**Tests:** `node test_rules.mjs`, `node test_fix.mjs` and `node test_more.mjs` (new, 131 asserts) all pass. Every new rule has at least 2 positive and 2 negative asserts, and the negatives include a commented-out line and a near miss.

**Browser 400-file cap:** every new file type is in `CHECK_FILES` through `MORE_FILES`, so `index.html` ranks it ahead of plain code files. The types are csproj/fsproj/vbproj, Directory.Build.props, global.json, go.mod, package.json, composer.json, `*requirements*.txt`, Pipfile, pyproject.toml, setup.cfg, Gemfile(.lock), pom.xml, build.gradle(.kts), netlify.toml, vercel.json and .sdkmanrc, plus YAML under `k8s|kube|kubernetes|manifests|deploy|charts|helm|kustomize/`. `results.json` has, per cloned repo, how many files are ranked first versus the total (for example google/adk-js: 32 of 1,394).

## Per family

The precision column comes from my own hand check of each hit in its source context (`hits-<family>.md`). It is either every new hit, or a seeded random 15 when there were more. Repos were found with GitHub code search, five per family, picked round-robin across the queries listed in `results.json`.

| # | Family | Status | Data verified / dropped | New hits (5 repos) | Hand-checked precision |
|---|---|---|---|---|---|
| 1 | .NET | shipped | uses existing `eol/dotnet.json` | 21 | **15/15** |
| 2 | Go | shipped | uses existing `eol/go.json` | 33 | **15/15** true; only 2/15 actionable (see below) |
| 3 | AWS SDK for JS v2 | shipped | `libraries.json` 1/1, 0 dropped | 17 | **15/15** |
| 4 | GitHub runner labels | shipped | 4/4 runners, 0 dropped | 6 | **6/6** |
| 5 | Docker OS base images | shipped | `docker-os-images.json` 15/15, 0 dropped | 23 | **15/15** |
| 6 | Kubernetes removed apiVersions | shipped | `k8s-removed-apis.json` 28/28 (pairs on kubernetes.io deprecation guide **and** dates on kubernetes.io release posts), 0 dropped | 50 | **15/15** (run 1 had 1 incidental FP: fixed and re-checked) |
| 7 | Web frameworks | shipped | `framework-eol.json` 18/18, 0 dropped | 3 (+1 recall fix) | **3/3** |
| 8 | Node / PHP / Ruby declarations | shipped | uses existing eol data | 5 (+1 incidental) | **6/6** |
| 9 | Google Maps legacy APIs | shipped | 3/3 rules, 0 dropped | 12 | **12/12** after the fix (run 1: 6/15) |
| 10 | Java / JDK (narrow) | shipped | `java-eol.json` 10/10, 0 dropped | 5 | **5/5** |

Verification logs: `verify-log.md`, `notes.md`. Raw scan output: `repos/`. Run log: `eval-log.md`.

### 1. .NET (spec 5a)
- **Reads:**
  - `*.csproj|*.fsproj|*.vbproj|Directory.Build.props`: `<TargetFrameworks?>…</…>`, split on `;`. Every TFM is checked after stripping `-windows`/`-android`, matching `net\d+.\d+` or `netcoreapp\d+.\d+`. `netstandard*`, `net4x` and `$(…)` are skipped.
  - `global.json`: `"version"`, only if the file has `"sdk"`.
  - `FROM mcr.microsoft.com/dotnet/(core/)?(sdk|aspnet|runtime|runtime-deps):X.Y`.
  - Workflow `dotnet-version:`.
  - `.tool-versions` `dotnet`.
- **Fixtures:** 14 asserts.
- **Examples:**
  - `microsoft/infersharp:Cilsil/Cilsil.csproj:5` `<TargetFramework>net6.0</TargetFramework>`
  - `ixre/cms:Dockerfile:37` `FROM mcr.microsoft.com/dotnet/aspnet:6.0-alpine`
  - `pardeike/Harmony:.github/workflows/docs.yml:34` `dotnet-version: 6.0.x`
- **Caveats:**
  - A wide multi-target line gives one hit per EOL TFM. Harmony's 12-TFM line produced 7 hits; they are all true, but noisy.
  - The replacement text comes from the existing `eolHit` and says "Move to 11". .NET 11 is STS; 10 is the LTS. This is existing wording, left unchanged.

### 2. Go (spec 5b)
- **Reads:**
  - `go.mod`: `^go 1.xx` (the message says it is the minimum version) and `^toolchain go1.xx` (exact).
  - Workflow `go-version:` (skips `stable`/`oldstable`).
- **Fixtures:** 9 asserts.
- **Examples:**
  - `browsh-org/browsh:.github/workflows/lint.yml:18` `go-version: 1.21.x`
  - `yassinebenaid/bunster:.github/workflows/ci.yml:37` `go-version: 1.22`
  - `grpc-ecosystem/go-grpc-middleware:go.mod:3` `go 1.24.0`
- **Precision:** all 15 claims are true. But 13/15 are `go` directive lines, mostly `go 1.14` in emicklei/go-restful's `examples/*/go.mod`, where a low minimum is intentional and harmless. So the hits are factually right but mostly not actionable. If this proves noisy, the next step is GAPS' "info unless the module has a `main` package", which needs repo-level context.

### 3. AWS SDK for JavaScript v2
- **Reads:**
  - `package.json`: parsed `dependencies`/`devDependencies` key `"aws-sdk"`; `peerDependencies` alone is ignored.
  - JS/TS code: `require('aws-sdk')`, `from 'aws-sdk'`, `import 'aws-sdk'` (including `aws-sdk/clients/*`). `@aws-sdk/*` never matches.
- **Source:** AWS blog, end of support 2025-09-08.
- **Category:** Frameworks.
- **Fixtures:** 10 asserts.
- **Examples:**
  - `stelligent/dromedary:package.json:43` `"aws-sdk": "^2.2.3"`
  - `mapbox/cfn-config:lib/actions.js:4` `var AWS = require('aws-sdk');`
- **Note:** `"aws-sdk": "latest"` (aws-samples/eb-node-express-sample) is correctly a hit: that package name only ever ships v2.

### 4. GitHub runner labels
- **Added:**

  | Label | Retired | Source |
  |---|---|---|
  | ubuntu-18.04 | 2023-04-03 | actions/runner-images#6002 |
  | macos-10.15 | 2022-12-01 | #5583 |
  | windows-2016 | 2022-04-01 | #5238; the removal was postponed from 15 Mar |
  | macos-11 | 2024-06-28 | github.blog changelog, 2024-05-19 |

  The changelog writes "macos 11", so macos-11 was verified by its quote, not by the label appearing on the page.
- **Fixtures:** 8 asserts.
- **Examples:**
  - `cocos2d/cocos2d-x:.github/workflows/main.yml:16` `runs-on: ubuntu-18.04`
  - `mysqljs/mysql:.github/workflows/ci.yml:9` `runs-on: ubuntu-18.04`
- **Recall note:** 3 of the 5 search-picked repos had already removed the label from their default branch; the code-search index is stale.

### 5. Docker OS base images (spec 1)
- **Reads:**
  - `FROM` in Dockerfile/Containerfile. `${VAR}` is resolved from `ARG VAR=default`, else skipped; registry prefix and `@sha256` are stripped.
  - Direct images: `debian:*`, `ubuntu:18.04|20.04|22.04` (and codenames), `alpine:3.17–3.22`, `amazonlinux:2` (not 2023), `centos:7`.
  - Variant tags: `-stretch|-buster|-bullseye|-bookworm` and `-alpine3.17–3.22`.
  - Floating `alpine:3` or `latest` never fires.
- **Message:** Debian/Ubuntu messages say "free security support ended (paid extended support exists)". Non-final stages add "this looks like a build stage".
- **Fixtures:** 16 asserts.
- **Examples:**
  - `zu1k/book-searcher:Dockerfile:12` `FROM debian:bullseye`
  - `RedisJSON/RedisJSON:Dockerfile.amazonlinux2:1` `FROM amazonlinux:2`
  - `botpress/botpress:Dockerfile:30` `FROM node:${NODE_VERSION}-bullseye-slim`
- **Ubuntu 22.04:** it now warns, because its standard support ends 2027-05-31, inside the 183-day window.

### 6. Kubernetes removed apiVersions (spec 4)
- **Reads:**
  - `*.ya?ml`, excluding `.github/workflows/`, `vendor/` and `third_party/`, and only in files with a column-0 `kind:`.
  - A column-0 `apiVersion:` is paired with the `kind:` of its own `---` document (resolved per line occurrence), and reported only if that (apiVersion, kind) pair is in the data.
  - Skipped: lines with `{{`, and lines right after a Helm `Capabilities`/`semverCompare`/`KubeVersion` guard or `{{ else }}`.
- **Message:** names the removal version and release date, e.g. "not served since Kubernetes v1.22 (released 2021-08-04)".
- **Dates:** each `removed` date is verified on the kubernetes.io release-announcement post for that version. GitHub release pages failed (the date is only an attribute there).
- **Fixtures:** 14 asserts, including regressions for:
  - two documents sharing one apiVersion line
  - a Helm guard on the second occurrence only
  - yacy's `{{- else -}}` fallback
- **Examples:**
  - `mpromonet/webrtc-streamer:deploy.yaml:38` `extensions/v1beta1` Ingress
  - `motiv-labs/janus:janus/templates/pdb.yaml:1` `policy/v1beta1` PodDisruptionBudget
  - `jpetazzo/container.training:k8s/portworx.yaml:1752` `storage.k8s.io/v1beta1` StorageClass
- **Fixed during eval:**
  - Identical `apiVersion:` lines were attributed to the first document's kind. Fixing this raised the count from 29 to 50.
  - The `{{- else -}}` fallback was reported (yacy `charts/yacy/templates/ingress.yaml:14`, FP).

### 7. Web frameworks (spec 2)
- **Django:**
  - `*requirements*.txt`, `requirements/*.txt` and `setup.cfg`: `==X.Y` or 3-part `~=X.Y.Z`.
  - `pyproject.toml`/`Pipfile`: `==`, Poetry bare (exact) or 3-part `~=`, plus PEP 621 strings. Caret, lower bounds and two-part `~=` never fire, because they allow newer minors.
- **Rails:**
  - `Gemfile.lock` `    rails (X.Y.Z)`.
  - `Gemfile`: 3-part `~>`/exact only.
- **Spring Boot:**
  - `pom.xml`: the `spring-boot-starter-parent|dependencies` artifactId, then the `<version>` inside the same element.
  - Gradle plugin `id … version` and `spring-boot-gradle-plugin:`.
- **Angular:** parsed `package.json` deps `@angular/core` with `^`/`~`/exact.
- **Message wording:** "open-source support ended (paid support may exist)".
- **Fixtures:** 23 asserts.
- **Examples:**
  - `highcharts/highcharts-angular:package.json:28` `"@angular/core": "^19.2.0"`
  - `zendesk/arturo:Gemfile.lock:154` `rails (7.2.3.1)`
- **Recall gaps the eval found:**
  - microsoft/playwright-pytest pins `Django==4.2.24` in `local-requirements.txt`, which was missed. Fixed: any `*requirements*.txt` is now read.
  - Poetry `django = "^5.1.0"` fired as 5.1 even though it allows 5.2 LTS. Fixed.
  - roytuts/spring-batch keeps its pom as `pom.xml_3.5.4`, and Appraisal `gemfiles/*.gemfile.lock` test matrices are not read. Both are intentional.

### 8. Node / PHP / Ruby declarations
- **Rule:** fire only when every version the constraint allows is EOL or inside the window, and report the highest allowed cycle.
- **Reads:**
  - `package.json` `engines.node`: `18`, `18.x`, `^18`, `~18`; `>=`/`||` never fire.
  - `netlify.toml` `NODE_VERSION`.
  - `vercel.json` `nodeVersion`. `"runtime": "nodejsXX.x"` there is already caught by the existing cloud-runtime check, labelled as Lambda.
  - `composer.json` `require.php` and `config.platform.php`. For example `^7.4` gives PHP 7.4, while `^8.1` is skipped because it allows 8.2+.
  - Gemfile `ruby "x.y.z"` or `~>`.
- **Fixtures:** 18 asserts.
- **Examples:**
  - `uku/Unblock-Youku:package.json:5` `"node": "18.x"`
  - `PHPAuth/PHPAuth:composer.json:13` `"php": "^7.4"`
  - `typesense/showcase-recipe-search:Gemfile:3` `ruby "2.7.2"`
  - `buttplugio/awesome-buttplug:netlify.toml:9` `NODE_VERSION = "22"`: Node 22 ends 2027-04-30, 146 days away.

### 9. Google Maps legacy APIs
- **Rules:** 3 added to `removed-fields.json`, source developers.google.com/maps/deprecations:

  | Feature | Date used | What the page says |
  |---|---|---|
  | Heatmap Layer | 2026-05-31 | "unavailable as of May 2026" (month only; end of month, as for Ubuntu and Java) |
  | Drawing Library | 2026-05-31 | same, month only |
  | KmlLayer | 2026-04-30 | exact date |

- **Patterns:** they require `new google.maps.…`, `google.maps.drawing.OverlayType.<MEMBER>` or a `<HeatmapLayer/DrawingManager/KmlLayer(F)>` JSX tag. Comment lines are excluded in the regex. Tier `breaks`: these are shutdowns, with `needs: google`.
- **Fixtures:** 12 asserts.
- **Examples:**
  - `RocketMap/RocketMap:static/js/statistics.js:458` `new google.maps.visualization.HeatmapLayer({`
  - `mysociety/fixmystreet:web/js/map-google.js:184` `new google.maps.KmlLayer(args)`
  - `fullstackreact/google-maps-react:src/components/HeatMap.js:73`
- **Run 1 (looser patterns):** 6/15. Seven hits were JSDoc comments (` * A wrapper around google.maps.KmlLayer`) and two were TypeScript type annotations; with tier `breaks` they would have failed CI. Fixed and re-run: 12/12.
- **Not covered:** `libraries=visualization` in HTML script tags, because `.html` is not scanned.

### 10. Java / JDK (spec 3, narrow)
- **Reads:** only sources where the vendor is known:
  - `FROM eclipse-temurin:N`
  - `mcr.microsoft.com/openjdk/jdk:N`
  - `container-registry.oracle.com/java/jdk:N`
  - `.sdkmanrc` `java=…-tem|ms|oracle`
  - `.tool-versions` `java temurin|microsoft|oracle-N`
- **Skipped on purpose:** `pom.xml` `<java.version>` and Gradle (vendor unknown), plain `openjdk:` (deprecated but undated), Corretto (no data), and `setup-java` (needs step-level parsing).
- **Oracle wording:** "Premier Support ended (Extended Support is paid)".
- **Fixtures:** 11 asserts.
- **Examples:**
  - `yacy/yacy_search_server:docker/Dockerfile:11` `FROM eclipse-temurin:24-jdk-noble`
  - `oracle/docker-images:OracleHTTPServer/dockerfiles/14.1.2.0.0/Dockerfile:42` `FROM container-registry.oracle.com/java/jdk:17.0.14`
  - `JDatePicker/JDatePicker:library/.sdkmanrc:3` `java=17.0.12-oracle`

## Prevalence re-run (10 repos from `specfaro-scan/eval/prevalence-results.jsonl`)

I took the first 10 repos in file order that cloned successfully. MCG-NJU/VideoChat3, braintrustdata/braintrust-sdk-javascript and QwenLM/qwen-code failed twice and were replaced by the next entries.

| Family | New hits | Repos with a new hit |
|---|---|---|
| go | 4 | google/adk-js (3: `go-version: '1.25'` and two `go 1.25.0` test modules), LongLeo287/OmniClaw (1) |
| every other family | 0 | none |

These are mostly TypeScript/Python AI repos, so the new families barely touch them. AI-model hits are unchanged (base and new totals are equal apart from the Go additions).

## New totals (what `rows.js` exports)

| | Before (`f8ea5bd`) | After |
|---|---|---|
| Deadlines (rows) | 635 | **714** (+79) |
| Distinct sources (row `source` URLs) | 54 | **74** (+20) |
| Categories | 5 | 7 (new: Frameworks, Base images) |

| Category | Rows before → after | Sources after | What was added |
|---|---|---|---|
| AI models | 474 → 474 | 18 | none |
| Runtimes | 40 → **50** | 9 | 10 vendor JDK lines (Temurin, Microsoft, Oracle). .NET and Go rows already existed; only detection was new |
| Frameworks | none → **19** | 6 | Django 5, Rails 4, Spring Boot 5, Angular 4, AWS SDK for JS v2 |
| Base images | none → **15** | 5 | Debian 4, Ubuntu 3, Alpine 6, Amazon Linux 2, CentOS 7 |
| GitHub Actions | 22 → **26** | 13 | ubuntu-18.04, macos-10.15, windows-2016, macos-11 |
| Cloud runtimes | 76 → 76 | 3 | none |
| Removed APIs | 23 → **54** | 20 | 28 Kubernetes apiVersion×kind, 3 Google Maps |

`coverage()` (the "What we check" list) now shows:

| Category | Count | Sources |
|---|---|---|
| Runtimes | 134 | 9 |
| GitHub Actions | 26 | 13 |
| Cloud runtimes | 76 | 3 |
| Removed APIs | 54 | 20 |
| Frameworks | 19 | 6 |
| Base images | 15 | 5 |

`deadlines.html` and `radar.js` read `CATS`/`rows` dynamically. Every row has a `cat` that is in `CATS`, string `who`/`what`, and a date that is null or YYYY-MM-DD.

## Known limits / follow-ups
- Comment lines still trip the pre-existing rules (runner labels, Removed APIs) until fix/precision merges.
- Go `go` directives are true but often not actionable (library minimums).
- .NET multi-target lines produce many hits. The "Move to 11" replacement text comes from the existing `eolHit`.
- Kubernetes JSON manifests are not read (YAML only).
- Docker Compose `image:` lines are not read (spec 1 phase 2).
