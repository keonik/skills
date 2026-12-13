---
name: deps-go
description: Survey, audit, upgrade and validate Go module dependencies (a go.mod) — go list -m -u, govulncheck at the toolchain that ships, go get and tidy, the go directive and toolchain line, stdlib CVEs, and replace for transitives. Use for any dependency update, CVE fix or upgrade sweep in a Go module. Follow deps-policy for what counts as done and how deep to validate.
---

# Dependencies in a Go module

Mechanics only. **deps-policy** decides scope, tiers and what's done; the project's Run and validate steps
supply the gate commands (usually `go vet ./... && go test ./...`). Run from the module directory.

## Survey

- `go list -m -u all`: every module with an available update in `[brackets]`. Most rows are indirect; act on
  what `go.mod` requires, and let the rest move with them.
- `govulncheck ./...` **at the Go version that ships**, not your local one. Read it from the builder image:
  `v=$(docker run --rm <golang builder image> go env GOVERSION)`, then
  `GOTOOLCHAIN=$v govulncheck ./...`. It reports only vulnerabilities in code paths the module calls.
- Changelogs: the module's repository releases; for `golang.org/x/*`, the Go issue tracker and commit log.

## Update

- `go get <module>@<version>`, then `go mod tidy`. Tidy drops requirements nothing imports, which is a removal:
  say so in the MR.
- A dependency can raise the `go` directive (e.g. `golang.org/x/*` requiring a newer Go). That's fine as long as
  the builder image and CI already run that Go line; otherwise the image bump goes in the same change.
- A Go 1.x toolchain bump (e.g. `golang:1.26-alpine` → `1.27-alpine`) is a minor: Go 1 keeps compatibility.
- `v2+` modules have a new import path (`/v2`) that `go list -m -u` never shows: check the module's releases
  when an advisory's fix is only there. It always needs code changes, so outside a security fix it's a
  planning issue. After the move, `git grep` the old path on the latest base right before merging: a branch
  merged meanwhile can bring it back and break the build.
- A transitive fix the direct dependency hasn't adopted: `go get <transitive>@<fixed>` (Go keeps the highest
  version required anywhere). Use a `replace` only for a fork or a local path, and say why in the MR.
- **Stdlib CVEs** are fixed by the Go patch release: bump the builder image's tag and, if the project sets one, the
  `toolchain` line. There's nothing to change in the dependency graph.

## Validate

- `go vet ./... && go test ./...` (or the project's commands) at the Go that ships (`GOTOOLCHAIN=$v`, as in
  Survey), on this branch and on main if anything fails.
- `go mod verify`, and a clean `git diff go.sum` after `go mod tidy` (no stray entries).
- `docker build` the image when the builder tag or `go` directive moved.
