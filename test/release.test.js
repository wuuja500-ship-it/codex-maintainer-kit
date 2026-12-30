import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildReleaseNotes, formatMarkdownReport } from "../src/index.js";

const cli = fileURLToPath(new URL("../bin/codex-maintainer-kit.js", import.meta.url));
const file = fileURLToPath(new URL("../examples/commits.txt", import.meta.url));
const report = buildReleaseNotes(readFileSync(file, "utf8"), "commits.txt");

function release(...args) {
  return spawnSync(process.execPath, [cli, "release", "--file", file, ...args], { encoding: "utf8" });
}

test("release defaults to the existing Markdown report", () => {
  for (const args of [[], ["--format", "markdown"]]) {
    const result = release(...args);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, formatMarkdownReport(report) + "\n");
  }
});

test("release JSON preserves the report groups", () => {
  const result = release("--format", "json");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), report);
});

test("release github emits a draft with the Markdown body", () => {
  const result = release("--format", "github");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    name: report.title,
    body: formatMarkdownReport(report),
    draft: true
  });
});

test("release refuses a missing or unknown format without printing a report", () => {
  for (const args of [["--format"], ["--format", "xml"]]) {
    const result = release(...args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /--format/);
  }
});
