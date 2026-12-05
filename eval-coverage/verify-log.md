# verify-mark log (one block per family)

## Family 3: providers/libraries.json (libraries/id/eol)
$ node ../verify-mark.mjs providers/libraries.json libraries id eol
providers/libraries.json: 1/1 verified

## Family 4: GitHub runner labels (temp copies eval-coverage/tmp-runners*.json)
$ node ../verify-mark.mjs eval-coverage/tmp-runners.json runners label date
eval-coverage/tmp-runners.json: 3/4 verified
 id missing: 1
   macos-11 | https://github.blog/changelog/2024-05-19-actions-upcoming-changes-to-github-hosted-macos-runners/
$ node ../verify-mark.mjs eval-coverage/tmp-runners2.json runners - date   # macos-11: page spells it "macos 11"; quote verified instead
eval-coverage/tmp-runners2.json: 1/1 verified
Shipped: ubuntu-18.04, macos-10.15, windows-2016, macos-11 (all 4; dropped none)

## Family 5: providers/docker-os-images.json (images/id/eol)
$ node ../verify-mark.mjs providers/docker-os-images.json images id eol
providers/docker-os-images.json: 15/15 verified
