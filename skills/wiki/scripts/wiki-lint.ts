import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";

const TYPES = ["decision", "problem", "subsystem", "playbook", "preference"];
const UNTYPED = ["index.md", "knowledge-map.md", "features.md"];
const STAGE = /\*\*(?:(?:Built|Tested|Shown|Measured)(?:, known problem)?|Ready)\.\*\*/g;
const ADR_DIRS = ["docs/adr", "docs/adr/superseded"];
const STATUS = /^(active|retired|superseded by (?<target>.+))$/;
const PAGE = new RegExp(`^(${TYPES.join("|")})-[^\\s:#]+$|^[^\\s:#]+\\.md$`);
const LINK = /\]\((?:\.\/)?([^)#:\s]+\.md)(?:#[^)]*)?\)/g;

export function problems(root: string, wiki = "wiki"): string[] {
  const dir = join(root, wiki);
  if (!existsSync(dir)) return [`${wiki}/: missing`];
  const all = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".md"));
  const pages = all.filter((name) => !name.includes(sep));
  const found = all.filter((name) => name.includes(sep)).map((name) => `${wiki}/${name}: pages sit flat in ${wiki}/`);
  if (!pages.includes("index.md")) found.push(`${wiki}/index.md: missing`);
  const listed = new Set(pages.includes("index.md") ? links(readFileSync(join(dir, "index.md"), "utf8")) : []);

  for (const page of pages) {
    const text = readFileSync(join(dir, page), "utf8");
    const at = `${wiki}/${page}`;
    if (page !== "index.md" && !listed.has(page)) found.push(`${at}: not listed in index.md`);
    for (const link of links(text))
      if (!existsSync(join(dir, link))) found.push(`${at}: links ${link}, which does not exist`);
    if (page === "features.md") found.push(...featureProblems(text).map((problem) => `${at}: ${problem}`));
    if (UNTYPED.includes(page)) continue;

    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    let meta: Record<string, unknown>;
    try {
      meta = ((front && Bun.YAML.parse(front[1])) ?? {}) as Record<string, unknown>;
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
      found.push(`${at}: status must be active, retired or "superseded by <target>"`);
      continue;
    }
    const target = status.groups?.target ?? "";
    const adr = target.match(/^ADR (\d{4})$/)?.[1];
    if (adr) {
      const exists = ADR_DIRS.some((dir) => {
        const adrDir = join(root, dir);
        return existsSync(adrDir) && readdirSync(adrDir).some((name) => name.startsWith(`${adr}-`));
      });
      if (!exists)
        found.push(`${at}: superseded by ADR ${adr}, which does not exist`);
    } else if (PAGE.test(target) && !existsSync(join(dir, target.endsWith(".md") ? target : `${target}.md`)))
      found.push(`${at}: superseded by ${target}, which does not exist`);
  }
  return found;
}

function featureProblems(text: string): string[] {
  const rows = [...text.matchAll(/^\| *`([^`|]+)` *\|.*$/gm)];
  if (!rows.length) return ["no feature rows"];
  const seen = new Set<string>();
  return rows.flatMap(([row, id]) => {
    const found: string[] = [];
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) found.push(`${id}: ID must be kebab-case`);
    if (seen.has(id)) found.push(`${id}: listed twice`);
    seen.add(id);
    if ((row.match(STAGE) ?? []).length !== 1)
      found.push(`${id}: needs one stage, such as **Built.** or **Shown, known problem.**`);
    return found;
  });
}

function links(text: string): string[] {
  return [...text.matchAll(LINK)].map((match) => match[1]);
}

if (import.meta.main) {
  const found = problems(process.cwd(), process.argv[2]);
  for (const line of found) console.error(line);
  if (found.length) process.exit(1);
  console.log("wiki ok");
}
