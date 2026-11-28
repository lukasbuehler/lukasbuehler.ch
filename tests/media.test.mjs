import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";

// Cloudflare Workers static assets reject any single file over 25 MiB.
const hardLimit = 25 * 1024 * 1024;
// Above these sizes a file still deploys, but should probably be compressed.
const MB = 1000 * 1000;
const budgets = [
  {
    kind: "image",
    max: 1 * MB,
    exts: [".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif", ".svg"],
  },
  { kind: "video", max: 10 * MB, exts: [".mp4", ".webm", ".mov"] },
];
const otherMax = 10 * MB;

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

const size = (bytes) => `${(bytes / MB).toFixed(1)} MB`;

test("public media stays within deploy limits and size budgets", (t) => {
  const tooLarge = [];
  for (const path of files("public")) {
    const bytes = statSync(path).size;
    if (bytes > hardLimit) tooLarge.push(`${path} (${size(bytes)})`);
    const ext = extname(path).toLowerCase();
    const budget = budgets.find((b) => b.exts.includes(ext));
    const max = budget?.max ?? otherMax;
    if (bytes > max) {
      const message = `large ${budget?.kind ?? "file"}: ${path} is ${size(bytes)}, budget ${size(max)}`;
      t.diagnostic(`warning: ${message}`);
    }
  }
  assert.deepEqual(
    tooLarge,
    [],
    "Cloudflare refuses static assets over 25 MiB",
  );
});
