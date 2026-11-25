import { test } from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const script = resolve("scripts/drafts.mjs");

function garden() {
  const root = mkdtempSync(join(tmpdir(), "garden-drafts-"));
  mkdirSync(join(root, "src/content/entries"), { recursive: true });
  writeFileSync(join(root, "src/content/entries/pk-spot.md"), "---\n---\n");
  writeFileSync(join(root, "shot.png"), "png");
  return root;
}

function run(root, args, input = "") {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    env: { ...process.env, GARDEN_ROOT: root },
    input,
    encoding: "utf8",
  });
}

const project = (slug = "new-thing", extra = []) => [
  "new",
  "--kind",
  "project",
  "--slug",
  slug,
  "--title",
  'A "quoted" title',
  "--description",
  "What it is.",
  "--from",
  "/somewhere/else",
  ...extra,
];

test("new writes only a draft: true README inside drafts/", () => {
  const root = garden();
  const result = run(
    root,
    project("new-thing", [
      "--topics",
      "Robotics, Simulation",
      "--link",
      "Site|https://example.com/?a=b",
      "--image",
      join(root, "shot.png"),
      "--image-alt",
      "A screenshot",
    ]),
    "Body with ![shot](./shot.png).\n\nTODO(lukas): why?\n",
  );
  assert.equal(result.status, 0, result.stderr);
  const text = readFileSync(join(root, "drafts/new-thing/README.md"), "utf8");
  assert.match(text, /^draft: true$/m);
  assert.match(text, /^title: "A \\"quoted\\" title"$/m);
  assert.match(text, /^topics: \["Robotics", "Simulation"\]$/m);
  assert.match(text, /^ {4}url: "https:\/\/example.com\/\?a=b"$/m);
  assert.match(text, /^draftedFrom: "\/somewhere\/else"$/m);
  assert.ok(existsSync(join(root, "drafts/new-thing/shot.png")));
  assert.match(result.stdout, /1 TODO\(lukas\)/);
  assert.deepEqual(readdirSync(join(root, "src/content/entries")), [
    "pk-spot.md",
  ]);
  assert.ok(!existsSync(join(root, "public")));
  rmSync(root, { recursive: true });
});

test("new rejects unsafe or invalid input", () => {
  const root = garden();
  const rejects = (args, input, pattern) => {
    const result = run(root, args, input);
    assert.notEqual(result.status, 0, args.join(" "));
    assert.match(result.stderr, pattern);
  };
  rejects(project("../escape"), "Body", /slug must be/);
  rejects(project("Bad_Slug"), "Body", /slug must be/);
  rejects(project("pk-spot"), "Body", /already exists.*--revises/);
  rejects(project("other", ["--revises"]), "Body", /needs an existing entry/);
  rejects(project("x", ["--description", " "]), "Body", /--description/);
  rejects(project(), "# Heading\n\nBody", /H1/);
  rejects(project(), "---\ntitle: x\n---\nBody", /frontmatter/);
  rejects(project(), "![missing](./nope.png)", /references \.\/nope\.png/);
  rejects(project("x", ["--link", "https://x.y"]), "Body", /--link/);
  assert.equal(run(root, project(), "Body").status, 0);
  rejects(project(), "Body", /--replace/);
  assert.equal(
    run(root, project("new-thing", ["--replace"]), "Again").status,
    0,
  );
  rmSync(root, { recursive: true });
});

test("promote moves a draft into entries and keeps it unpublished", () => {
  const root = garden();
  run(
    root,
    project("new-thing", [
      "--image",
      join(root, "shot.png"),
      "--image-alt",
      "A screenshot",
    ]),
    "See ![shot](./shot.png).",
  );
  const draft = join(root, "drafts/new-thing/README.md");
  writeFileSync(
    draft,
    readFileSync(draft, "utf8").replace("draft: true", "draft: false"),
  );
  const result = run(root, ["promote", "new-thing"]);
  assert.equal(result.status, 0, result.stderr);
  const text = readFileSync(
    join(root, "src/content/entries/new-thing.md"),
    "utf8",
  );
  assert.match(text, /^draft: true$/m);
  assert.doesNotMatch(text, /drafted/);
  assert.doesNotMatch(text, /\.\/shot\.png/);
  assert.match(text, /src: \/images\/projects\/new-thing\/shot\.png/);
  assert.match(text, /\(\/images\/projects\/new-thing\/shot\.png\)/);
  assert.ok(
    existsSync(join(root, "public/images/projects/new-thing/shot.png")),
  );
  assert.ok(!existsSync(join(root, "drafts/new-thing")));
  rmSync(root, { recursive: true });
});

test("promote refuses revisions of existing entries", () => {
  const root = garden();
  run(root, project("pk-spot", ["--revises"]), "Revised body");
  const result = run(root, ["promote", "pk-spot"]);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /git diff --no-index/);
  assert.equal(
    readFileSync(join(root, "src/content/entries/pk-spot.md"), "utf8"),
    "---\n---\n",
  );
  rmSync(root, { recursive: true });
});

test("the inbox is outside the content loader and git", () => {
  assert.match(
    readFileSync("src/content.config.ts", "utf8"),
    /base: "\.\/src\/content\/entries"/,
  );
  const ignored = spawnSync("git", [
    "check-ignore",
    "-q",
    "drafts/example/README.md",
  ]);
  assert.equal(ignored.status, 0, "drafts/* is gitignored");
  const readme = spawnSync("git", ["check-ignore", "-q", "drafts/README.md"]);
  assert.equal(readme.status, 1, "drafts/README.md stays tracked");
});
