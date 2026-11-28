---
name: garden-draft
description: Draft a note or project page for Lukas's digital garden (lukasbuehler.ch) into its private review inbox, in his writing style. Use when the user says "draft a note for the garden", "add this project to the garden", "write a garden page about this", "update the garden page for X", or similar. It only saves an unpublished draft for Lukas to review; it never publishes, commits or edits the site.
---

# Garden draft

Write a draft note or project page for Lukas's digital garden and leave it in the garden's private inbox for review.

The garden repository is at `/Users/lukas/development/personal/digital_garden`. Below, `$GARDEN` means that path. You are usually working in a different project; that project is your source material.

## Hard rules

- Save drafts only with `node $GARDEN/scripts/drafts.mjs new …`. Do not create, edit, move or delete any other file in `$GARDEN`.
- Never run `promote`, never set `draft: false`, never run git commands in `$GARDEN`, and never deploy. Publishing is Lukas's decision.
- Never invent experiences, opinions, feelings, quotes, dates, numbers or results. Where the piece needs something only Lukas knows, write a visible line `TODO(lukas): <specific question>` and continue. The site build fails while a published entry still has one, so they are safe to leave.
- Do not put private material in a draft: secrets, private repository URLs, client or employer details, unreleased plans, or personal data about other people. If you are unsure whether something is public, leave it out and add a `TODO(lukas)` question.

## Draft folder

Each draft is one folder in the inbox that holds the text and its media:

```
$GARDEN/drafts/<slug>/
├── README.md        the note or project page (written by the script)
├── cover.png        --image: project cover image
└── demo.mp4         --asset: any other image or video the body shows
```

Attach media that helps the piece: screenshots, diagrams, renders, short demo videos from the source project. Pass each file with `--image` or `--asset`; the script copies it into the folder. In the body, reference it by file name, `![What it shows](./screenshot.png)`, or for video:

```html
<figure>
  <video controls playsinline preload="metadata" aria-label="What the video shows">
    <source src="./demo.mp4" type="video/mp4" />
  </video>
  <figcaption>Short factual caption.</figcaption>
</figure>
```

Supported: png, jpg, jpeg, webp, gif, svg, avif, mp4, webm. File names may use only letters, digits, dots, hyphens and underscores; copy and rename a file first if needed. Only attach media that may be public. To add media to an existing draft, run `new` again with `--replace`, the full body and the new `--asset` files; files already in the folder are kept.

## Steps

1. **Pick the kind.** "Add the project" → `--kind project`. "Draft a note about…" → `--kind note`. Do both only when asked.
2. **Learn the voice.** Read `$GARDEN/docs/writing-style.md` in full, then the two exemplars from its table that are closest to this piece.
3. **Check what exists.** List `$GARDEN/src/content/entries/` and run `node $GARDEN/scripts/drafts.mjs list`. If the project already has a page, propose a revision instead: reuse its slug with `--revises` and write the full revised page body, keeping its frontmatter values unless they are wrong. If you already drafted this piece earlier, add `--replace`.
4. **Gather facts from the source project:** its README, docs, recent git history, the live site or store link if it is public, and what the user told you in this conversation. For a note, the user's own words and opinions are the substance; ask them for their view if they gave none, or leave `TODO(lukas)` lines.
5. **Write the body** in Markdown, following the style guide. Never use em dashes, en dashes or spaced hyphens as punctuation; hyphens only inside words and as list bullets. Do not include frontmatter or an `#` H1: the layout supplies the title. Use `##` for sections. Link Lukas's published entries with wiki links such as `[[projects/pk-spot|PK Spot]]`. Reference attached media as `./file.png`.
6. **Save it.** Write the body to a temporary file and run the command below.
7. **Report back** with the draft path, a two-line summary, every `TODO(lukas)` question, and this next step for Lukas: `npm run drafts -- promote <slug>` in the garden.

## Command

```sh
node /Users/lukas/development/personal/digital_garden/scripts/drafts.mjs new \
  --kind project \
  --slug my-project \
  --title "My Project" \
  --description "One or two plain sentences about what it is." \
  --topics "Robotics, Simulation" \
  --status "Experimental" \
  --link "My Project Website|https://example.com" \
  --image ./docs/screenshot.png --image-alt "What the image shows" --image-caption "Short factual caption." \
  --body-file /tmp/my-project-body.md
```

| Flag | Notes |
| --- | --- |
| `--kind` | `note` or `project`. Required. |
| `--slug` | Lowercase words joined by hyphens. Becomes the URL, `/notes/<slug>/` or `/projects/<slug>/`. Required. |
| `--title`, `--description` | Required, non-empty. See the style guide for the form. |
| `--topics` | Comma-separated, short, capitalised like existing entries (`Robotics`, `Machine learning`). |
| `--status` | Projects: a factual state, such as `Live on web` or `Master's thesis · ETH Zürich · 2026`. |
| `--project-group`, `--project-type` | Projects only. `personal` (default), `academic` or `archive` (archived school projects); type such as `Semester project`. |
| `--link` | Repeatable, `Label|https://url`. Public URLs only. |
| `--image`, `--image-alt`, `--image-caption` | Project cover image. Copied into the draft. |
| `--asset` | Repeatable. Extra images or videos the body references as `./name`. |
| `--body-file` | The Markdown body. Stdin also works. |
| `--revises` | The slug is an existing entry and this draft proposes a revision. |
| `--replace` | Overwrite your own earlier draft with the same slug. |
| `--from` | Source project path. Defaults to the current directory. |

The script forces `draft: true`, writes only to `$GARDEN/drafts/<slug>/`, and refuses to overwrite published entries. If it rejects your input, fix the input; do not work around it by writing files yourself.

Do not add a `published` date or `featured` value. Lukas sets those when he publishes.
