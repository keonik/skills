# Dependencies in a Cargo project

The repo's validation supplies the gate commands (usually `cargo fmt --check && cargo clippy --all-targets --locked -- -D warnings && cargo test --locked`). A unit is a Cargo **workspace** (one `Cargo.lock` at its root, however many member crates) or a lone crate. Run from that root. A library crate may not commit `Cargo.lock`: with none tracked, survey and bump the ranges in `Cargo.toml`, and say that nothing pins what ships.

## Survey

- `cargo update --dry-run`: what a re-lock would move inside the declared ranges. It never crosses a major.
- Majors: `cargo outdated --workspace --root-deps-only` (the `cargo-outdated` tool) when installed; otherwise
  compare each `Cargo.toml` requirement against `cargo search <crate> --limit 1` or the crates.io page.
- Advisories: `cargo audit` (the RustSec database) reads `Cargo.lock`, so it reports exactly what's locked. Where the
  repo has `deny.toml`, `cargo deny check advisories` is the gate the repo already chose; run that one. Both
  list unmaintained and yanked crates: report them, they have no fix version.
- Reach: `cargo tree -i <crate>` names the path from your code to the crate; add `-e normal` to drop dev and
  build-only dependencies.
- Changelogs: the crate's repository releases or `CHANGELOG.md`. On `0.x` each minor is a major.

## Update

- Move only what you mean to: `cargo update -p <crate>` (in-range) or `cargo update -p <crate> --precise <version>`.
  A bare `cargo update` re-locks everything.
- A requirement like `serde = "1.0"` is a caret range and already allows `1.x`. Raise the floor to the version you lock
  (`"1.0.200"`), so a re-lock can't fall back; a major is an edit to the requirement (`cargo add <crate>@<version>`).
  Avoid `=` exact requirements in a library: they conflict with other crates' ranges downstream.
- **Transitive** fix its parent hasn't adopted: `cargo update -p <crate> --precise <fixed>` works while the parent's
  range allows it. Past the range, `[patch.crates-io]` to a fixed release or fork is the override: it moves every
  consumer, so policy.md's **Overrides** proof applies. Name the parent in the PR and add a hold.
- **Several versions of one crate** in the lock are normal across majors; `cargo tree -d` lists them. An advisory
  may hit only one of them.
- The toolchain: `rust-toolchain.toml` pins what builds, and `rust-version` in `Cargo.toml` is the minimum a crate
  promises. A dependency raising its own MSRV above the project's is an effort bump: raise `rust-version` and the
  CI toolchain together, or hold the dependency. Compiler and std fixes ship in the next Rust release: bump the
  pinned toolchain and the builder image's tag.
- Features: an upgrade can change a crate's default features. Read `cargo tree -e features -i <crate>` before and after.

## Validate

- The repo's checks, with `--locked`, so a stale lock fails instead of re-resolving: `cargo build --locked --all-targets`, then `cargo test --locked`, `cargo clippy` and `cargo fmt --check` as the repo does. Run `--workspace` and with the feature sets CI uses.
- `cargo update --dry-run` afterwards moves nothing you didn't mean to.
- `cargo audit` (or `cargo deny check`) again on the branch.
- `docker build` the image when the lock, the toolchain or the builder tag moved.
