import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

export type Adr = {
  file: string;
  title: string;
  status?: string;
  summary?: string;
  governs: string[];
};

const ADR_DIR = "docs/adr";

export function readAdr(root: string, file: string): Adr {
  const text = readFileSync(join(root, file), "utf8");
  const front = text.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = (front ? Bun.YAML.parse(front[1]) : {}) as Partial<Adr>;
  const title = text.match(/^# (.+)$/m)?.[1] ?? file;
  return {
    file,
    title,
    status: meta.status,
    summary: meta.summary,
    governs: Array.isArray(meta.governs) ? meta.governs : [],
  };
}

export function loadAdrs(root: string): Adr[] {
  return readdirSync(join(root, ADR_DIR))
    .filter((name) => /^\d{4}-.+\.md$/.test(name))
    .toSorted()
    .map((name) => readAdr(root, `${ADR_DIR}/${name}`));
}

const STATUS = /^(accepted|retired|superseded by \d{4})$/;
const active = (adr: Adr) => adr.status === "accepted";

export function governedFiles(root: string, adr: Adr): string[] {
  return adr.governs.flatMap((glob) => [
    ...new Bun.Glob(glob).scanSync({ cwd: root, onlyFiles: true }),
  ]);
}

export function problems(root: string, adrs: Adr[]): string[] {
  const found: string[] = [];
  for (const adr of adrs) {
    if (!adr.status || !STATUS.test(adr.status)) {
      found.push(`${adr.file}: status must be accepted, retired or "superseded by NNNN"`);
      continue;
    }
    if (!active(adr)) continue;
    if (!adr.summary) found.push(`${adr.file}: no summary`);
    if (adr.governs.length === 0) found.push(`${adr.file}: governs lists no files`);
    for (const glob of adr.governs) {
      if (new Bun.Glob(glob).scanSync({ cwd: root, onlyFiles: true }).next().done)
        found.push(`${adr.file}: governs "${glob}" matches no file`);
    }
  }
  return found;
}

export function governing(root: string, adrs: Adr[], paths: string[]): Adr[] {
  return adrs.filter(
    (adr) =>
      active(adr) &&
      governedFiles(root, adr).some((file) =>
        paths.some((path) => file === path || file.startsWith(`${path.replace(/\/$/, "")}/`)),
      ),
  );
}

function changedFiles(root: string): string[] {
  const git = (...args: string[]) =>
    Bun.spawnSync(["git", ...args], { cwd: root })
      .stdout.toString()
      .split("\n")
      .filter(Boolean);
  const base = git("merge-base", "origin/main", "HEAD")[0] ?? "HEAD";
  return [
    ...new Set([
      ...git("diff", "--name-only", base),
      ...git("ls-files", "--others", "--exclude-standard"),
    ]),
  ];
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, "..");
  const args = process.argv.slice(2);
  const adrs = loadAdrs(root);

  if (args[0] === "--check") {
    const found = problems(root, adrs);
    for (const line of found) console.error(line);
    if (found.length > 0) {
      console.error(
        `\n${found.length} ADR problem(s). See docs/adr/README.md for the frontmatter.`,
      );
      process.exit(1);
    }
    process.exit(0);
  }

  const paths =
    args[0] === "--changed"
      ? changedFiles(root)
      : args.map((path) => relative(root, resolve(process.cwd(), path)));
  if (paths.length === 0) {
    console.error("usage: bun run adrs <path…> | --changed | --check");
    process.exit(2);
  }
  const width = Math.max(0, ...adrs.map((adr) => adr.file.length));
  const found = governing(root, adrs, paths);
  if (found.length === 0) console.log(`No ADR governs ${paths.length} path(s).`);
  for (const adr of found) {
    console.log(`${adr.file.padEnd(width)}  ${adr.summary ?? adr.title}`);
  }
}
