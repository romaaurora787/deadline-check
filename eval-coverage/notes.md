# Notes

## Family 6 (Kubernetes removed apiVersions)
Pass 1 (deprecation guide, apis/id/removed): 28/28 verified.
Pass 2: GitHub release tag pages do not contain release dates as page text
(<relative-time> attributes), so removed_date_source now points at the official
kubernetes.io release-announcement blog posts (dates are page text there).
Temp copy with source := removed_date_source, idKey := "1-NN" (hyphenated
version, present on the page), dateKey := removed: 28/28 verified. All entries
ship with verified `removed` dates (see verify-log.md).
