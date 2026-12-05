# Coverage eval — java

Repos: yacy/yacy_search_server (via `"FROM eclipse-temurin:24" filename:Dockerfile`), oracle/docker-images (via `"container-registry.oracle.com/java/jdk" filename:Dockerfile`), JDatePicker/JDatePicker (via `"-oracle" filename:.sdkmanrc`), slackhq/astra (via `"FROM eclipse-temurin:24" filename:Dockerfile`), Minds/mobile-native (via `"-oracle" filename:.sdkmanrc`)

New hits in this family: 5

- `yacy/yacy_search_server:docker/Dockerfile:11` — Temurin 24 [eol]
  Eclipse Temurin 24 reached end of support on 2025-09-30. Move to Java 25 (LTS).

```
   8: 
   9: 
   10: ## builder image
>> 11: FROM eclipse-temurin:24-jdk-noble AS builder
   12: 
   13: # Install needed packages not in base image
   14: RUN for i in 1 2 3; do \
```

- `yacy/yacy_search_server:docker/Dockerfile:34` — Temurin 24 [eol]
  Eclipse Temurin 24 reached end of support on 2025-09-30. Move to Java 25 (LTS).

```
   31:     sed -i "/server.https=false/c\server.https=true" /opt/yacy_search_server/defaults/yacy.init
   32: 
   33: ## build final image
>> 34: FROM eclipse-temurin:24-jdk-noble AS app
   35: 
   36: LABEL maintainer="Michael Peter Christen <mc@yacy.net>"
   37: 
```

- `oracle/docker-images:OracleHTTPServer/dockerfiles/14.1.2.0.0/Dockerfile:42` — Oracle JDK 17 [eol]
  Oracle Premier Support for JDK 17 ended on 2026-09-30 (Extended Support is paid). Move to Java 21 or 25.

```
   39: #
   40: # Pull JDK 17 image from OCR as  base image
   41: # -----------------------------------------
>> 42: FROM container-registry.oracle.com/java/jdk:17.0.14
   43: 
   44: # Environment variables required for this build (do NOT change)
   45: # ----------------------------------------------
```

- `JDatePicker/JDatePicker:library/.sdkmanrc:3` — Oracle JDK 17 [eol]
  Oracle Premier Support for JDK 17 ended on 2026-09-30 (Extended Support is paid). Move to Java 21 or 25.

```
   1: # Enable auto-env through the sdkman_auto_env config
   2: # Add key=value pairs of SDKs to use below
>> 3: java=17.0.12-oracle
   4: maven=3.9.12
   5: 
```

- `slackhq/astra:Dockerfile:5` — Temurin 24 [eol]
  Eclipse Temurin 24 reached end of support on 2025-09-30. Move to Java 25 (LTS).

```
   2: COPY . /work/
   3: RUN cd /work; mvn package -DskipTests
   4: 
>> 5: FROM eclipse-temurin:24-jre-noble
   6: ARG CA_CERTIFICATES_REFRESH=2026-10-21
   7: RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
   8:  && dpkg --compare-versions "$(dpkg-query -W -f='${Version}' ca-certificates)" ge 20260816ubuntu0.24.04.1 \
```
