import { expect, test } from "bun:test";
import { tally } from "./tally";

test("counts repeats", () => {
  expect(tally(["a", "b", "a"]).get("a")).toBe(2);
});
