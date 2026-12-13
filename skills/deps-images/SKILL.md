---
name: deps-images
description: "Survey, scan, upgrade and validate container base images (FROM lines in Dockerfiles, image: in compose files) — finding newer tags on the same line, trivy scans that don't lie, floating vs pinned tags, end-of-life bases, and which image majors need a human (data directories, OS jumps). Use for any base-image update or image CVE fix. Follow deps-policy for what counts as done and how deep to validate."
---

# Container base images

Mechanics only. **deps-policy** decides scope, tiers and what's done.

## Survey

- Every `FROM` in every tracked Dockerfile (resolve `ARG` defaults; skip stage aliases), and every third-party
  `image:` in compose files and CI config (`.gitlab-ci.yml`, `.github/workflows/`).
- Newer tags on the same line, from Docker Hub:
  `curl -s "https://hub.docker.com/v2/repositories/<ns>/<repo>/tags?page_size=100&ordering=last_updated"`
  (official images use the `library/` namespace). Other OCI registries list tags at
  `https://<registry>/v2/<repo>/tags/list` (gcr.io answers without a token).
- Versions pinned in Dockerfile `ARG`s (database extensions such as pg_search, timescaledb, Apache AGE): survey
  them against their releases too. An extension upgrade on a stateful database is a planning issue.
- Scan: `trivy image --download-db-only` once, then **one at a time**
  `trivy image --image-src remote --platform linux/amd64 --skip-db-update --severity HIGH,CRITICAL --ignore-unfixed <image>`.
  Parallel scans race on trivy's cache. `--image-src remote` scans the registry's current amd64 image, not a
  stale local copy, and a `docker pull --platform` on an arm host leaves a store trivy can't read.
- Scan the built images too, not only their bases: `docker buildx build --load --platform linux/amd64 -t
  scan-<name> ...`, then `trivy image --image-src docker --skip-db-update --ignore-unfixed scan-<name>`. A
  binary the base ships (gosu in the Postgres images) or a package the Dockerfile installs shows only there. If
  the deploy platform exports a per-image report (an SBOM, a vulnerability CSV), it scans what actually runs:
  read it as well.
- In a multi-stage Dockerfile, label each finding by stage: only the final stage ships. A build-stage base
  still matters when its runtime is copied or compiled into the result (`bun build --compile` embeds Bun).

## Update

- **Same line** (a patch or minor of the same major: `alpine:3.23` → `3.24`, `postgres:18.6` → `18.7`,
  `golang:1.26` → `1.27`): a minor, done in the run.
- **Major of a stateful image** (`postgres:17` → `18`): the on-disk format changes. Existing volumes need
  `pg_upgrade` or dump/restore, and extensions (e.g. Apache AGE) must move to their build for the new major in
  the same change. Planning issue; a human rehearses the upgrade on a copy of real data.
- **OS or runtime major** (`ubuntu:22.04` → `24.04`, `python:3.12` → `3.14`): package names and versions change
  under every `apt-get install`. Planning issue unless the image builds and its end-to-end job runs clean.
- **Floating tags** (`:latest`, `3.12-slim`, `17-trixie`) have nothing to bump in the repo; they pick up fixes
  only on a rebuild that pulls (`docker build --pull`, `docker compose pull`), since a cached base never moves.
  Report them, and recommend pinning anything whose drift could break a build.
- **Distro packages newer than the base image** (the distro has a fix, the image isn't rebuilt yet; `apk list -u`
  or `apt list --upgradable` inside it is non-empty): don't wait for upstream. Upgrade in the final stage, before
  anything else installs: `apk upgrade --no-cache`, or `apt-get update && apt-get upgrade -y`.
- **A binary the base ships, built with an old toolchain** (trivy lists `stdlib` or Go modules under a file such
  as `/usr/local/bin/gosu`): a newer base tag won't help while upstream keeps that build. Rebuild the same release
  in a build stage with a current toolchain and copy it over the base's path. Compile on the build host for the
  target (`FROM --platform=$BUILDPLATFORM`, `GOARCH=$TARGETARCH`): Go and gcc fault under QEMU. The old copy
  stays in its lower layer; scanners that read the final filesystem (trivy, a deploy platform's scanner) see only the new one.
- **End of life**: report any base past its support window even when the scan is clean, citing the vendor's
  published dates (endoflife.date), not memory.

## Validate

- `docker build -f <Dockerfile> <context>` for every changed Dockerfile, then re-scan the built image.
- A rebuilt binary: check the copy the container runs, e.g. `docker run --rm --entrypoint gosu <image> --version`
  reports the new toolchain.
- Run anything that bind-mounts host paths (smoke scripts, data dirs) from under `$HOME`: Docker Desktop doesn't
  share `/private/tmp`, so a mount there fails on both sides.
- Anything with a runtime job (an import, a migration) needs that job run once on the new image. If an agent
  can't run it, the issue names the check.
