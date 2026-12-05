# Notes

## Family 6 (Kubernetes removed apiVersions)
verify-mark pass 1 (deprecation guide, apis/id/removed): 28/28 verified.
Pass 2 (release pages: source := removed_date_source, idKey removed_in, dateKey removed):
0/28 — GitHub release tag pages do not contain the release date as page text
(the date is rendered from a <relative-time> attribute / JSON payload), so no
entry's `removed` date could be verified there. Per the brief, all `removed`
dates were set to null and detection ships anyway (pass 1 verified the
apiVersion/kind pairs on kubernetes.io). Hits therefore carry date: null and the
message omits the "(released ...)" clause.
