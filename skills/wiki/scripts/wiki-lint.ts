import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const TYPES = ["decision", "problem", "subsystem", "playbook", "preference"];
const UNTYPED = ["index.md", "knowledge-map.md"];
const STATUS = /^(active|retired|superseded by (ADR (\d{4})|\S+))$/;

export function problems(root: string, wiki = "wiki"): string[] {
  const dir = join(root, wiki);
  const pages = readdirSync(dir).filter((name) => name.endsWith(".md"));
  const found: string[] = [];
  const index = pages.includes("index.md") ? readFileSync(join(dir, "index.md"), "utf8") : "";
  if (!index) found.push(`${wiki}/index.md: missing`);

  for (const page of pages) {
    const text = readFileSync(join(dir, page), "utf8");
    const at = `${wiki}/${page}`;
    if (page !== "index.md" && !index.includes(`](${page})`)) found.push(`${at}: not listed in index.md`);
    for (const [, link] of text.matchAll(/\]\(([^)#:\s]+\.md)(#[^)]*)?\)/g))
      if (!existsSync(join(dir, link))) found.push(`${at}: links ${link}, which does not exist`);
    if (UNTYPED.includes(page)) continue;

    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    let meta: Record<string, unknown>;
    try {
      meta = front ? Bun.YAML.parse(front[1]) as Record<string, unknown> : {};
    } catch (error) {
      found.push(`${at}: invalid frontmatter: ${(error as Error).message}`);
      continue;
    }
    const type = String(meta.type ?? "");
    if (!TYPES.includes(type)) found.push(`${at}: type must be one of ${TYPES.join(", ")}`);
    else if (!page.startsWith(`${type}-`)) found.push(`${at}: filename must start with "${type}-"`);
    if (!meta.summary) found.push(`${at}: no summary`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(meta.date ?? ""))) found.push(`${at}: date must be YYYY-MM-DD`);
    const status = String(meta.status ?? "").match(STATUS);
    if (!status) {
      found.push(`${at}: status must be active, retired or "superseded by <page or ADR NNNN>"`);
      continue;
    }
    const [, , target, adr] = status;
    if (adr) {
      const adrDir = join(root, "docs/adr");
      if (!existsSync(adrDir) || !readdirSync(adrDir).some((name) => name.startsWith(`${adr}-`)))
        found.push(`${at}: superseded by ADR ${adr}, which does not exist`);
    } else if (target && !existsSync(join(dir, target.endsWith(".md") ? target : `${target}.md`)))
      found.push(`${at}: superseded by ${target}, which does not exist`);
  }
  return found;
}

if (import.meta.main) {
  const found = problems(process.cwd(), process.argv[2]);
  for (const line of found) console.error(line);
  if (found.length) process.exit(1);
  console.log("wiki ok");
}
