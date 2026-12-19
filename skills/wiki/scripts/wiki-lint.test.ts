import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { problems } from "./wiki-lint";

const root = mkdtempSync(join(tmpdir(), "wiki-"));
afterAll(() => rmSync(root, { recursive: true }));

const write = (path: string, text: string) => {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text);
};
const page = (type: string, status: string) =>
  `---\ntype: ${type}\nsummary: One line.\nstatus: ${status}\ndate: 2026-12-14\n---\n\n# Title\n`;

write("docs/adr/0007-paywall.md", "");
write("docs/adr/superseded/0003-billing.md", "");
write("wiki/decision-billing.md", page("decision", "superseded by ADR 0003"));
write("wiki/decision-paywall.md", page("decision", "superseded by ADR 0007"));
write("wiki/decision-hosting.md", page("decision", "superseded by decision-hosting-v2"));
write("wiki/decision-hosting-v2.md", page("decision", "active"));
write("wiki/decision-review.md", page("decision", "superseded by the code-review skill"));
write("wiki/decision-docs.md", page("decision", "superseded by https://example.com/docs"));
write("wiki/features.md", "| ID | Stage |\n|---|---|\n| `share-link` | **Shown, known problem.** #7 |\n| `offline` | **Ready.** |\n");
write("wiki/knowledge-map.md", "# Map\n\nSee [hosting](decision-hosting-v2.md).\n");
write(
  "wiki/index.md",
  "# Index\n\n- [map](knowledge-map.md)\n- [billing](decision-billing.md)\n- [paywall](./decision-paywall.md#why)\n- [hosting](decision-hosting.md)\n- [hosting v2](decision-hosting-v2.md)\n- [review](decision-review.md)\n- [docs](decision-docs.md)\n- [features](features.md)\n",
);

test("a sound wiki passes, superseded by a page or an ADR that exists in docs/adr/ or docs/adr/superseded/, a skill or a URL", () => {
  expect(problems(root)).toEqual([]);
});

test("the lint names a page with bad frontmatter, a page missing from the index or in a subfolder, and a dead link or supersession", () => {
  write("wiki/problem-drift.md", "---\n# only a comment\n---\n\nSee [gone](gone.md).\n");
  write("wiki/playbook-seed.md", page("decision", "superseded by ADR 0009"));
  write("wiki/subsystem-sync.md", page("subsystem", "active").replace("2026-12-14", "last week"));
  write("wiki/decision-cdn.md", page("decision", "superseded by decision-cdn-v2"));
  write("wiki/old/decision-nested.md", page("decision", "active"));
  expect(problems(root).toSorted()).toEqual(
    [
      "wiki/problem-drift.md: not listed in index.md",
      "wiki/problem-drift.md: links gone.md, which does not exist",
      "wiki/problem-drift.md: type must be one of decision, problem, subsystem, playbook, preference",
      "wiki/problem-drift.md: no summary",
      "wiki/playbook-seed.md: filename must start with \"decision-\"",
      "wiki/playbook-seed.md: superseded by ADR 0009, which does not exist",
      "wiki/playbook-seed.md: not listed in index.md",
      "wiki/problem-drift.md: date must be YYYY-MM-DD",
      "wiki/problem-drift.md: status must be active, retired or \"superseded by <target>\"",
      "wiki/subsystem-sync.md: not listed in index.md",
      "wiki/subsystem-sync.md: date must be YYYY-MM-DD",
      "wiki/decision-cdn.md: not listed in index.md",
      "wiki/decision-cdn.md: superseded by decision-cdn-v2, which does not exist",
      "wiki/old/decision-nested.md: pages sit flat in wiki/",
    ].toSorted(),
  );
});

test("the lint names a feature with a repeated or malformed ID, or without one known stage", () => {
  write(
    "wiki/features.md",
    "| `share-link` | **Shown.** |\n| `share-link` | **Built.** |\n| `Share Link` | **Built.** |\n| `offline` | Works |\n| `ask` | **Ready, known problem.** |\n",
  );
  const stage = "needs one stage, such as **Built.** or **Shown, known problem.**";
  expect(problems(root).filter((line) => line.startsWith("wiki/features.md"))).toEqual([
    "wiki/features.md: share-link: listed twice",
    "wiki/features.md: Share Link: ID must be kebab-case",
    `wiki/features.md: offline: ${stage}`,
    `wiki/features.md: ask: ${stage}`,
  ]);
  write("wiki/features.md", "# Features\n");
  expect(problems(root)).toContain("wiki/features.md: no feature rows");
});
