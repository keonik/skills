#!/usr/bin/env bun
const xml = await Bun.file(process.argv[2]).text();
const attr = (attrs: string, key: string) => attrs.match(new RegExp(`\\b${key}="([^"]*)"`))?.[1] ?? "";
const failed = new Set<string>();
for (const [, attrs, body = ""] of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
	if (!/<(failure|error)\b/.test(body)) continue;
	failed.add(`${attr(attrs, "classname") || attr(attrs, "file")} > ${attr(attrs, "name")}`);
}
if (failed.size) console.log([...failed].sort().join("\n"));
