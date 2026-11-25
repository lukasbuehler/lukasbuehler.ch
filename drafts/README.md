# Draft inbox

Agents write unreviewed garden drafts here with `scripts/drafts.mjs new` (see `skills/garden-draft/SKILL.md`). Everything in this folder except this file is gitignored, and the content loader only reads `src/content/entries/`, so nothing here is built, committed or deployed.

Each draft is a folder: `drafts/<slug>/README.md` with any images or videos beside it, referenced as `./file.png`.

```sh
npm run drafts -- list            # what is waiting
npm run drafts -- promote <slug>  # move into src/content/entries/ (still draft: true)
```

Edit a draft in place before promoting it if you like. `promote` copies its assets into `public/`, rewrites `./file` paths, drops the `drafted*` fields and keeps `draft: true`. Publishing is still a manual change to `draft: false`. A published entry that still contains a `TODO(lukas)` marker fails the build.

A draft with `draftRevises: true` proposes changes to an existing entry. `promote` refuses it and prints a diff command; merge those by hand.
