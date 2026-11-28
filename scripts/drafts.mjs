#!/usr/bin/env node
// Private review inbox for agent-written garden drafts.
//
//   new      Agents: write drafts/<slug>/README.md. Never published.
//   list     Show the drafts waiting for review.
//   promote  Lukas: move a reviewed draft into src/content/entries/ (still draft: true).
//
// drafts/ is gitignored and outside the content loader, so nothing here can
// reach the site until it is promoted and its draft flag is changed by hand.
import { parseArgs } from "node:util";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(
  process.env.GARDEN_ROOT ??
    join(dirname(fileURLToPath(import.meta.url)), ".."),
);
const inbox = join(root, "drafts");
const entries = join(root, "src/content/entries");
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const imageTypes = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif"];
const videoTypes = [".mp4", ".webm"];
const todoMarker = /TODO\(lukas\)/g;

function fail(message) {
  console.error(`drafts: ${message}`);
  process.exit(1);
}

const yaml = (value) => JSON.stringify(value);
const today = () => new Date().toISOString().slice(0, 10);
const entryExists = (slug) =>
  [".md", ".mdx"].some((ext) => existsSync(join(entries, slug + ext)));
const isAsset = (name) =>
  [...imageTypes, ...videoTypes].includes(extname(name).toLowerCase());
const countTodos = (text) => (text.match(todoMarker) ?? []).length;

function checkSlug(slug) {
  if (!slug || !slugPattern.test(slug))
    fail(`slug must be lowercase words joined by hyphens, got "${slug ?? ""}"`);
}

function readBody(file) {
  if (file) return readFileSync(file, "utf8");
  if (process.stdin.isTTY) fail("pass the body with --body-file or stdin");
  return readFileSync(0, "utf8");
}

function newDraft(args) {
  const { values: v } = parseArgs({
    args,
    options: {
      kind: { type: "string" },
      slug: { type: "string" },
      title: { type: "string" },
      description: { type: "string" },
      topics: { type: "string" },
      status: { type: "string" },
      "project-group": { type: "string" },
      "project-type": { type: "string" },
      link: { type: "string", multiple: true, default: [] },
      image: { type: "string" },
      "image-alt": { type: "string" },
      "image-caption": { type: "string" },
      asset: { type: "string", multiple: true, default: [] },
      from: { type: "string" },
      "body-file": { type: "string" },
      revises: { type: "boolean", default: false },
      replace: { type: "boolean", default: false },
    },
  });

  if (!["note", "project"].includes(v.kind))
    fail('--kind must be "note" or "project"');
  checkSlug(v.slug);
  const title = v.title?.trim();
  const description = v.description?.trim();
  if (!title) fail("--title is required");
  if (!description) fail("--description is required");
  if (v.kind !== "project" && (v["project-group"] || v["project-type"]))
    fail("--project-group and --project-type are only for projects");
  if (
    v["project-group"] &&
    !["personal", "academic", "archive"].includes(v["project-group"])
  )
    fail('--project-group must be "personal", "academic" or "archive"');
  if (v.image && !v["image-alt"]?.trim()) fail("--image needs --image-alt");

  const links = v.link.map((raw) => {
    const split = raw.indexOf("|");
    const label = raw.slice(0, split).trim();
    const url = raw.slice(split + 1).trim();
    let parsed;
    try {
      parsed = new URL(url);
    } catch {}
    if (split < 1 || !label || !/^https?:$/.test(parsed?.protocol ?? ""))
      fail(`--link must look like "Label|https://example.com", got "${raw}"`);
    return { label, url };
  });

  if (entryExists(v.slug) && !v.revises)
    fail(
      `src/content/entries/${v.slug} already exists. Pass --revises to propose a revision of it, or choose another slug.`,
    );
  if (v.revises && !entryExists(v.slug))
    fail(`--revises needs an existing entry named ${v.slug}`);

  const dir = join(inbox, v.slug);
  const readme = join(dir, "README.md");
  if (existsSync(readme) && !v.replace)
    fail(
      `drafts/${v.slug} already exists. Pass --replace to overwrite your own draft.`,
    );

  const body = readBody(v["body-file"]).trim();
  if (!body) fail("the body is empty");
  if (/^---\s*$/m.test(body.split("\n")[0]))
    fail("the body must not contain frontmatter; pass metadata as flags");
  if (/^# /m.test(body))
    fail("the layout supplies the H1 from the title; start sections with ##");

  const sources = [...(v.image ? [v.image] : []), ...v.asset];
  for (const source of sources) {
    const name = basename(source);
    if (!existsSync(source)) fail(`asset not found: ${source}`);
    if (!isAsset(name)) fail(`unsupported asset type: ${name}`);
    if (!/^[A-Za-z0-9._-]+$/.test(name))
      fail(`rename the asset to letters, digits, dots, hyphens: ${name}`);
  }

  const referenced = [
    ...body.matchAll(/\]\(\.\/([^)\s]+)\)|src="\.\/([^"]+)"/g),
  ].map((match) => match[1] ?? match[2]);
  const available = new Set([
    ...sources.map((source) => basename(source)),
    ...(existsSync(dir) ? readdirSync(dir) : []),
  ]);
  for (const name of referenced)
    if (!available.has(name))
      fail(`the body references ./${name}; add it with --asset or --image`);

  const from =
    v.from ?? (resolve(process.cwd()) === root ? undefined : process.cwd());
  const lines = [
    "---",
    `title: ${yaml(title)}`,
    `description: ${yaml(description)}`,
    `kind: ${v.kind}`,
    v["project-group"] && `projectGroup: ${v["project-group"]}`,
    v["project-type"] && `projectType: ${yaml(v["project-type"].trim())}`,
    "draft: true",
    v.topics &&
      `topics: [${v.topics
        .split(",")
        .map((topic) => topic.trim())
        .filter(Boolean)
        .map(yaml)
        .join(", ")}]`,
    v.status && `status: ${yaml(v.status.trim())}`,
    v.image && "image:",
    v.image && `  src: ./${basename(v.image)}`,
    v.image && `  alt: ${yaml(v["image-alt"].trim())}`,
    v.image &&
      v["image-caption"] &&
      `  caption: ${yaml(v["image-caption"].trim())}`,
    links.length && "links:",
    ...links.flatMap(({ label, url }) => [
      `  - label: ${yaml(label)}`,
      `    url: ${yaml(url)}`,
    ]),
    from && `draftedFrom: ${yaml(from)}`,
    `draftedAt: ${today()}`,
    v.revises && "draftRevises: true",
    "---",
  ].filter(Boolean);

  mkdirSync(dir, { recursive: true });
  for (const source of sources)
    copyFileSync(source, join(dir, basename(source)));
  writeFileSync(readme, `${lines.join("\n")}\n\n${body}\n`);

  console.log(`Draft saved: ${readme}`);
  const todos = countTodos(body);
  if (todos) console.log(`${todos} TODO(lukas) marker(s) left for review.`);
  console.log("Not published. Lukas reviews it with: npm run drafts -- list");
}

function field(text, name) {
  const match = text.match(new RegExp(`^${name}:\\s*(.+)$`, "m"));
  if (!match) return "";
  try {
    return JSON.parse(match[1]);
  } catch {
    return match[1].trim();
  }
}

function listDrafts() {
  const drafts = existsSync(inbox)
    ? readdirSync(inbox, { withFileTypes: true }).filter(
        (item) =>
          item.isDirectory() && existsSync(join(inbox, item.name, "README.md")),
      )
    : [];
  if (!drafts.length) return console.log("No drafts waiting for review.");
  for (const { name } of drafts) {
    const text = readFileSync(join(inbox, name, "README.md"), "utf8");
    const notes = [
      field(text, "kind"),
      field(text, "draftedAt"),
      field(text, "draftRevises") && `revises ${name}`,
      countTodos(text) && `${countTodos(text)} TODO`,
      field(text, "draftedFrom") && `from ${field(text, "draftedFrom")}`,
    ].filter(Boolean);
    console.log(`${name}: ${field(text, "title")}\n  ${notes.join(" · ")}`);
  }
}

function promote([slug]) {
  checkSlug(slug);
  const dir = join(inbox, slug);
  const readme = join(dir, "README.md");
  if (!existsSync(readme)) fail(`no draft at drafts/${slug}/README.md`);
  let text = readFileSync(readme, "utf8");
  const target = join(entries, `${slug}.md`);

  if (field(text, "draftRevises"))
    fail(
      `this draft proposes a revision of an existing entry. Compare and merge it by hand:\n  git diff --no-index ${relative(process.cwd(), target)} ${relative(process.cwd(), readme)}`,
    );
  if (entryExists(slug)) fail(`src/content/entries/${slug} already exists`);
  const kind = field(text, "kind");
  if (!["note", "project"].includes(kind)) fail("the draft has no valid kind");

  const copies = readdirSync(dir)
    .filter(isAsset)
    .map((name) => {
      const video = videoTypes.includes(extname(name).toLowerCase());
      const url = video
        ? `/videos/${slug}/${name}`
        : `/images/${kind}s/${slug}/${name}`;
      return { name, url, path: join(root, "public", url) };
    });
  for (const { path } of copies)
    if (existsSync(path)) fail(`refusing to overwrite ${relative(root, path)}`);

  for (const { name, url, path } of copies) {
    mkdirSync(dirname(path), { recursive: true });
    copyFileSync(join(dir, name), path);
    text = text.split(`./${name}`).join(url);
  }
  text = text
    .replace(/^(draftedFrom|draftedAt|draftRevises):.*\n/gm, "")
    .replace(/^draft:.*$/m, "draft: true");

  writeFileSync(target, text);
  rmSync(dir, { recursive: true });

  console.log(`Moved to ${relative(root, target)} (still draft: true).`);
  for (const { path } of copies)
    console.log(
      `Copied ${relative(root, path)}. Files in public/ deploy even while the entry is a draft.`,
    );
  const todos = countTodos(text);
  if (todos)
    console.log(
      `${todos} TODO(lukas) marker(s) remain. A published entry with one fails the build.`,
    );
  console.log(
    `To publish: set draft: false${kind === "note" ? " and add published: YYYY-MM-DD" : ""}, then preview with npm run dev.`,
  );
}

const [command, ...rest] = process.argv.slice(2);
if (command === "new") newDraft(rest);
else if (command === "list") listDrafts();
else if (command === "promote") promote(rest);
else
  fail(
    "usage: drafts.mjs new --kind note|project --slug <slug> --title <t> --description <d> [options] < body.md\n       drafts.mjs list\n       drafts.mjs promote <slug>",
  );
