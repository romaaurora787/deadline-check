# Coverage eval — docker

Repos: zu1k/book-searcher (via `"FROM debian:bullseye" filename:Dockerfile`), automl/auto-sklearn (via `"FROM ubuntu:20.04" filename:Dockerfile`), botpress/botpress (via `"FROM node" "bullseye" filename:Dockerfile`), RedisJSON/RedisJSON (via `"FROM amazonlinux:2" filename:Dockerfile`), Dusk-Labs/dim (via `"FROM debian:bullseye" filename:Dockerfile`)

New hits in this family: 23 (showing seeded random sample of 15, seed=42)

- `botpress/botpress:Dockerfile:30` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
   27: # generate
   28: RUN pnpm build --filter='!@botpress/vai' --filter='!@botpress/zai' --filter='!llmz'
   29: 
>> 30: FROM node:${NODE_VERSION}-bullseye-slim AS base
   31: 
   32: ENV PORT=8081
   33: EXPOSE ${PORT}
```

- `Dusk-Labs/dim:.github/workflows/Dockerfile.ci:61` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13).

```
   58:     ; fi
   59: 
   60: 
>> 61: FROM debian:bullseye
   62: ENV RUST_BACKTRACE=full
   63: ENV DEBIAN_FRONTEND=noninteractive
   64: RUN apt-get update && apt-get install -y \
```

- `zu1k/book-searcher:Dockerfile:12` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13).

```
   9: COPY --from=frontend /source/frontend/dist /source/frontend/dist
   10: RUN cd /source && cargo build --release -p book-searcher
   11: 
>> 12: FROM debian:bullseye
   13: 
   14: COPY --from=backend /source/target/release/book-searcher /book-searcher
   15: 
```

- `RedisJSON/RedisJSON:Dockerfile:26` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13).

```
   23: 
   24: #----------------------------------------------------------------------------------------------
   25: FROM redisfab/redisearch:master-x64-bullseye AS search
>> 26: FROM redisfab/redis:6.2.7-x64-bullseye
   27: 
   28: WORKDIR /data
   29: 
```

- `zu1k/book-searcher:Dockerfile:1` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
>> 1: FROM --platform=$BUILDPLATFORM node:20-bullseye as frontend
   2: 
   3: COPY . /source
   4: RUN cd /source/frontend && npm install --legacy-peer-deps && npm run build
```

- `RedisJSON/RedisJSON:Dockerfile.focal:1` — Ubuntu 20.04 [eol]
  Ubuntu 20.04 free security support ended on 2025-05-31 (paid extended support exists). Move to ubuntu:24.04 or ubuntu:26.04.

```
>> 1: FROM ubuntu:20.04
   2: 
   3: WORKDIR /workspace
   4: ENV DEBIAN_FRONTEND=noninteractive
```

- `botpress/botpress:integrations/chat/Dockerfile:44` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13).

```
   41: RUN pnpm --filter @botpress/cli run bundle
   42: RUN pnpm --filter @botpresshub/chat run build
   43: 
>> 44: FROM node:${NODE_VERSION}-bullseye-slim AS deploy
   45: 
   46: COPY --from=base /usr/app/integrations/chat/.botpress/dist/index.cjs ./index.cjs
   47: COPY integrations/chat/server.js ./server.js
```

- `RedisJSON/RedisJSON:Dockerfile.jammy:1` — Ubuntu 22.04 [eol]
  Ubuntu 22.04 free security support ends on 2027-05-31 (177 days) (paid extended support exists). Move to ubuntu:24.04 or ubuntu:26.04.

```
>> 1: FROM ubuntu:22.04
   2: 
   3: WORKDIR /workspace
   4: ENV DEBIAN_FRONTEND=noninteractive
```

- `zu1k/book-searcher:Dockerfile:6` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
   3: COPY . /source
   4: RUN cd /source/frontend && npm install --legacy-peer-deps && npm run build
   5: 
>> 6: FROM rust:1.70.0-bullseye as backend
   7: 
   8: COPY . /source
   9: COPY --from=frontend /source/frontend/dist /source/frontend/dist
```

- `RedisJSON/RedisJSON:Dockerfile.bullseye:1` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13).

```
>> 1: FROM debian:bullseye
   2: 
   3: WORKDIR /workspace
   4: ENV DEBIAN_FRONTEND=noninteractive
```

- `RedisJSON/RedisJSON:Dockerfile:3` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
   1: 
   2: #----------------------------------------------------------------------------------------------
>> 3: FROM redisfab/redis:6.2.7-x64-bullseye AS redis
   4: FROM debian:bullseye-slim AS builder
   5: 
   6: RUN if [ -f /root/.profile ]; then sed -ie 's/mesg n/tty -s \&\& mesg -n/g' /root/.profile; fi
```

- `RedisJSON/RedisJSON:Dockerfile:25` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
   22: RUN make build SHOW=1
   23: 
   24: #----------------------------------------------------------------------------------------------
>> 25: FROM redisfab/redisearch:master-x64-bullseye AS search
   26: FROM redisfab/redis:6.2.7-x64-bullseye
   27: 
   28: WORKDIR /data
```

- `Dusk-Labs/dim:.github/workflows/Dockerfile.ci:31` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
   28: #RUN /static/ffmpeg -version
   29: #RUN /static/ffprobe -version
   30: 
>> 31: FROM debian:bullseye AS dim
   32: ARG DEBIAN_FRONTEND=noninteractive
   33: ARG TARGETPLATFORM
   34: WORKDIR /dim
```

- `botpress/botpress:integrations/chat/Dockerfile:12` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
   9: ARG NODE_VERSION=22.17.0
   10: ARG PNPM_VERSION=10.29.3
   11: 
>> 12: FROM node:${NODE_VERSION}-bullseye-slim AS base
   13: 
   14: WORKDIR /usr/app
   15: 
```

- `RedisJSON/RedisJSON:Dockerfile.amazonlinux2:1` — Amazon Linux 2 [eol]
  Amazon Linux 2 reached end of life on 2026-06-30. Move to amazonlinux:2023.

```
>> 1: FROM amazonlinux:2
   2: 
   3: WORKDIR /workspace
   4: 
```

## Found incidentally (in dotnet repos)

- `microsoft/infersharp:Dockerfile:1` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
>> 1: FROM mcr.microsoft.com/dotnet/sdk:6.0-bullseye-slim AS base
   2: 
   3: FROM base AS backend
   4: # mkdir the man/man1 directory due to Debian bug #863199
```

- `microsoft/infersharp:Dockerfile:72` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13).

```
   69: RUN dotnet publish -c Release Cilsil/Cilsil.csproj -r linux-x64
   70: RUN dotnet build Examples/proj/proj.csproj
   71: 
>> 72: FROM debian:bullseye-slim AS release
   73: RUN apt-get update && apt-get install --yes --no-install-recommends curl ca-certificates
   74: WORKDIR infersharp
   75: COPY --from=backend /infer-release/usr/local /infersharp/infer
```

- `casadi/casadi:misc/Dockerfile.doc:1` — Ubuntu 22.04 [eol]
  Ubuntu 22.04 free security support ends on 2027-05-31 (177 days) (paid extended support exists). Move to ubuntu:24.04 or ubuntu:26.04.

```
>> 1: FROM ubuntu:22.04
   2: 
   3: RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt install sudo -y
   4: 
```

- `casadi/casadi:misc/Dockerfile.web:1` — Ubuntu 22.04 [eol]
  Ubuntu 22.04 free security support ends on 2027-05-31 (177 days) (paid extended support exists). Move to ubuntu:24.04 or ubuntu:26.04.

```
>> 1: FROM ubuntu:22.04
   2: 
   3: RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt install sudo -y
   4: 
```

- `openscad/openscad:scripts/docker/appimage-base/Dockerfile:4` — Ubuntu 22.04 [eol]
  Ubuntu 22.04 free security support ends on 2027-05-31 (177 days) (paid extended support exists). Move to ubuntu:24.04 or ubuntu:26.04. This looks like a build stage; the image you ship may differ.

```
   1: # -----------------------------------------------------------------------------
   2: # Base image
   3: # -----------------------------------------------------------------------------
>> 4: FROM ubuntu:22.04 AS base
   5: ENV DEBIAN_FRONTEND=noninteractive
   6: ENV CMAKE_GENERATOR=Ninja
   7: 
```

- `motiv-labs/janus:Dockerfile:2` — Debian 10 (buster) [eol]
  Debian 10 (buster) free security support ended on 2024-06-30 (paid extended support exists). Move to debian:trixie (13). This looks like a build stage; the image you ship may differ.

```
   1: ####### Start from a golang base image ###############
>> 2: FROM golang:1.13.6-buster as builder
   3: LABEL maintainer="Motiv Labs <dev@motivsolutions.com>"
   4: WORKDIR /app
   5: COPY ./ ./
```

- `motiv-labs/janus:Dockerfile:11` — Ubuntu 20.04 [eol]
  Ubuntu 20.04 free security support ended on 2025-05-31 (paid extended support exists). Move to ubuntu:24.04 or ubuntu:26.04.

```
   8: 
   9: RUN make build
   10: 
>> 11: FROM ubuntu:20.04 as prod
   12: 
   13: COPY --from=builder /app/cassandra/schema.sql /usr/local/bin
   14: 
```

- `boz/kail:Dockerfile:1` — Alpine 3.17 [eol]
  Alpine 3.17 reached end of life on 2024-11-22. Move to alpine:3.25.

```
>> 1: FROM alpine:3.17.3 as alpine_builder
   2: RUN apk --no-cache add ca-certificates
   3: RUN apk --no-cache add tzdata
   4: ENTRYPOINT ["/kail"]
```

- `mysociety/fixmystreet:docker/Dockerfile-development:1` — Debian 11 (bullseye) [eol]
  Debian 11 (bullseye) free security support ended on 2026-08-31 (paid extended support exists). Move to debian:trixie (13).

```
>> 1: FROM debian:bullseye
   2: ARG DEBIAN_FRONTEND=noninteractive
   3: # git used by script/bootstrap to update submodules, perl just needed, postgresql for test running
   4: RUN apt-get -qq update && apt-get -qq -y install git perl postgresql
```
