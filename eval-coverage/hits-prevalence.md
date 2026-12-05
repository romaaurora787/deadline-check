# Coverage eval — prevalence re-run

## MCG-NJU/VideoChat3

SKIPPED: clone failed: Command failed: git clone --depth 1 https://github.com/MCG-NJU/VideoChat3 E:\Hackathons\accelerate-me\specfaro-scan-coverage\eval-coverage\work\MCG-NJU__VideoChat3
Cloning into 'E:\Hackathons\accelera

## google/adk-js

New hits by family: {"go":3} (base 661 -> new 664)

- `:.github/workflows/cross-language-integration.yml:23` — Go 1.25 [eol]
  Go 1.25 reached end of life on 2026-08-19: no security fixes since.

```
   20:       - name: Setup Go
   21:         uses: actions/setup-go@v5
   22:         with:
>> 23:           go-version: '1.25'
   24: 
   25:       - name: Install dependencies
   26:         run: npm install
```

- `:tests/cross_language/a2a/go_ts/go_client/go.mod:3` — Go 1.25 [eol]
  Go 1.25 reached end of life on 2026-08-19: no security fixes since. Note: go.mod's go line is the minimum Go version the module supports, not necessarily the one you build with.

```
   1: module go_client_test
   2: 
>> 3: go 1.25.0
   4: 
   5: require (
   6: 	google.golang.org/adk v1.0.0
```

- `:tests/cross_language/a2a/ts_go/go_backend/go.mod:3` — Go 1.25 [eol]
  Go 1.25 reached end of life on 2026-08-19: no security fixes since. Note: go.mod's go line is the minimum Go version the module supports, not necessarily the one you build with.

```
   1: module go_agent_test
   2: 
>> 3: go 1.25.0
   4: 
   5: require (
   6: 	github.com/a2aproject/a2a-go v0.3.10
```
## Azure-Samples/azure-openai-chat-frontend

New hits by family: {} (base 0 -> new 0)

## cortexkit/antigravity-auth

New hits by family: {} (base 89 -> new 89)

## VeriTeknik/pluggedin-app

New hits by family: {} (base 162 -> new 162)

## dctanner/jelly

New hits by family: {} (base 9 -> new 9)

## udecode/plate

New hits by family: {} (base 32 -> new 32)

## prismatic-io/components

New hits by family: {} (base 10 -> new 10)

## Twigpine/openclaude

New hits by family: {} (base 2093 -> new 2093)

## braintrustdata/braintrust-sdk-javascript

SKIPPED: clone failed: Command failed: git clone --depth 1 https://github.com/braintrustdata/braintrust-sdk-javascript E:\Hackathons\accelerate-me\specfaro-scan-coverage\eval-coverage\work\braintrustdata__braintrust-sdk-jav

## sanidhyy/lovable-clone

New hits by family: {} (base 4 -> new 4)

## QwenLM/qwen-code

SKIPPED: clone failed: Command failed: git clone --depth 1 https://github.com/QwenLM/qwen-code E:\Hackathons\accelerate-me\specfaro-scan-coverage\eval-coverage\work\QwenLM__qwen-code
Cloning into 'E:\Hackathons\accelerate-m

## LongLeo287/OmniClaw

New hits by family: {"go":1} (base 710 -> new 711)

- `:ecosystem/skills/cli2/payload/go.mod:3` — Go 1.16 [eol]
  Go 1.16 reached end of life on 2022-03-15: no security fixes since. Note: go.mod's go line is the minimum Go version the module supports, not necessarily the one you build with.

```
   1: module github.com/planetscale/cli
   2: 
>> 3: go 1.16
   4: 
   5: require (
   6: 	github.com/AlecAivazis/survey/v2 v2.3.1
```
