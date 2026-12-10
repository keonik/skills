#!/usr/bin/env bun
// Prints one line per failed test in a Playwright JSON report, sorted.
// Usage: bun e2e-fails.ts <e2e-results.json>
type Suite = { title: string; file?: string; specs?: Spec[]; suites?: Suite[] };
type Spec = { title: string; file: string; line: number; tests: { status: string }[] };

const report: { suites: Suite[] } = await Bun.file(process.argv[2]).json();
const failed = new Set<string>();
const walk = (suite: Suite, path: string[]) => {
	const here = suite.file && suite.title === suite.file ? path : [...path, suite.title];
	for (const spec of suite.specs ?? [])
		if (spec.tests.some((t) => t.status === "unexpected"))
			failed.add(`${spec.file} › ${[...here, spec.title].filter(Boolean).join(" › ")}`);
	for (const child of suite.suites ?? []) walk(child, here);
};
for (const suite of report.suites) walk(suite, []);
if (failed.size) console.log([...failed].sort().join("\n"));
