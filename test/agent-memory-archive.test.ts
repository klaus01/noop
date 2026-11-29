import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AGENT_MEMORY_BUDGET, archiveAgentMemory } from "../src/core";

const fileOf = (text: string) => {
  const dir = mkdtempSync(join(tmpdir(), "agent-memory-"));
  const f = join(dir, "memory.md");
  writeFileSync(f, text);
  return { dir, f };
};
// mostly CJK: about 3 UTF-8 bytes per character
const cjk = (i: number) => `- 第${String(i).padStart(3, "0")}条：自动处理合并请求前先看运行记录里的分类和计划动作再下结论好吗 _(T-${i}, 2026-11-29)_`;

test("a CJK memory that fits the prompt tail in characters is not archived, even when it is over the budget in bytes", () => {
  const entries = Array.from({ length: 80 }, (_, i) => cjk(i));
  const text = `# lead memory\n\n## MR\n${entries.join("\n")}\n`;
  expect(text.length).toBeLessThan(AGENT_MEMORY_BUDGET);
  expect(Buffer.byteLength(text)).toBeGreaterThan(AGENT_MEMORY_BUDGET);
  const { dir, f } = fileOf(text);
  expect(archiveAgentMemory(f, "T-1")).toEqual([]);
  expect(readFileSync(f, "utf8")).toBe(text);
  expect(readdirSync(dir)).toEqual(["memory.md"]);
});

