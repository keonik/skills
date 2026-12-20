import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "drift.ts");

function drift(manifests: Record<string, object>) {
  const dir = mkdtempSync(join(tmpdir(), "drift-"));
  for (const [path, body] of Object.entries(manifests)) {
    mkdirSync(join(dir, path.replace(/package\.json$/, "")), { recursive: true });
    writeFileSync(join(dir, path), JSON.stringify(body));
  }
  const run = Bun.spawnSync(["bun", script], { cwd: dir });
  return run.stdout.toString();
}

test("peer ranges are compatibility statements, not drift", () => {
  const out = drift({
    "package.json": { workspaces: ["packages/*"] },
    "packages/a/package.json": { peerDependencies: { react: "^18" } },
    "packages/b/package.json": { peerDependencies: { react: "^19" } },
  });
  expect(out).toContain("no drift");
});

test("manifests outside the workspaces globs (fixtures, examples) are ignored", () => {
  const out = drift({
    "package.json": { workspaces: ["packages/*"], dependencies: { zod: "^3" } },
    "packages/a/package.json": { dependencies: { zod: "^3" } },
    "examples/demo/package.json": { dependencies: { zod: "^4" } },
  });
  expect(out).toContain("no drift");
});

test("two workspaces declaring different ranges of one dependency drift", () => {
  const out = drift({
    "package.json": { workspaces: ["packages/*"] },
    "packages/a/package.json": { dependencies: { zod: "^3" } },
    "packages/b/package.json": { dependencies: { zod: "^4" } },
  });
  expect(out).toContain("zod  (2 ws) ← DRIFT");
});
