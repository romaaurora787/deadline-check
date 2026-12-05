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

## Family 6: providers/k8s-removed-apis.json — two passes
$ node ../verify-mark.mjs providers/k8s-removed-apis.json apis id removed
providers/k8s-removed-apis.json: 28/28 verified
$ node ../verify-mark.mjs eval-coverage/tmp-k8s.json apis removed_in removed   # source := removed_date_source
eval-coverage/tmp-k8s.json: 0/28 verified
 quote/date missing: 28  (release dates are not page text on GitHub release tag pages)
-> all `removed` dates set to null; see eval-coverage/notes.md

## Family 7: providers/framework-eol.json (frameworks/id/eol)
$ node ../verify-mark.mjs providers/framework-eol.json frameworks id eol
providers/framework-eol.json: 18/18 verified

## Family 9: Google Maps rules (temp copy eval-coverage/tmp-maps.json, rules/-/-)
$ node ../verify-mark.mjs eval-coverage/tmp-maps.json rules - -
eval-coverage/tmp-maps.json: 3/3 verified
Merged into providers/removed-fields.json (3 rules, all shipped as shutdown/breaks).

## Family 10: providers/java-eol.json (jdks/id/eol)
$ node ../verify-mark.mjs providers/java-eol.json jdks id eol
providers/java-eol.json: 10/10 verified
