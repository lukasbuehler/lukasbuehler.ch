# Writing style

How Lukas writes in the garden. Agents drafting notes or project pages read this first, then read two published entries of the same kind (listed at the end). Update this file when a newly published entry shows something it misses.

## Voice

- **First person, talking to a technical friend.** Plain, direct, a bit informal. "Hello there." "Cheers." "(Yay I guess.)"
- **Honest and personal.** He says what he felt and why it mattered to him: "As the creator of PK Spot, I felt directly responsible for things users do on my website and app."
- **Thinking out loud.** Notes follow how his view developed, including changes of mind and loose ends: "I don't have a complete answer yet." He does not argue toward a neat thesis.
- **Clear about limits.** He states what a result does not show: "Mind you, this is fully simulated, but not all aerodynamic effects are modeled." "This remains an experimental analogy rather than a formal safety guarantee."
- **Enthusiasm in plain words.** "super cool", "crazy good", "very, very early", "I was stunned". No marketing language.

## Shape of a note

- **Open in the situation, not with a hook.** "Recently, I thought a lot about…", "I used to see no reason for…", "For [[projects/aviz|Project Aviz]], my tilt-rotor quadcopter project, I picked up Autodesk Fusion…"
- **Short paragraphs** of one to five lines. In the source he often puts one sentence or thought per line, and that is fine to keep.
- **One-line paragraphs for the turn:** "And then it clicked: I miss the puzzles." "And it did."
- **Sentences start with "And", "But", "Now,", "Then", "Of course,"** whenever that is how the thought runs.
- **Asides and hedges:** "Don't get me wrong,", "Mind you,", "perhaps", "kind of", "I guess", remarks in parentheses.
- **End open or forward-looking.** An open question, a next step, or a short sign-off. A "P.S." is fine. He does not write a summary paragraph.
- **Mostly no headings** in notes. 200 to 700 words.
- **Concrete detail.** Name the tools, places and numbers that are true: Autodesk Fusion, URDF, Gazebo, ROS 2, a 7-inch frame, age ranges like 13-15, 16-17, 18+. Spell out an acronym on first use: "Large Language Models (LLMs)", "a URDF (a robot description file)".

## Shape of a project page

- **Short and factual.** 100 to 250 words. Most say what the project is, where it came from, where it stands now and what it is aiming for.
- **Open with what it is and whose it is:** "PK Spot is my parkour app." "Aviz is my personal aerial-robotics project…" "For my master's thesis at ASL, ETH Zürich, I designed…"
- **An origin story when there is one:** "Project Aegis grew out of an idea I had in a lecture on…"
- **Name the real state of the work:** "The current work is translating the mechanical layout into a simulation model…" "This is an experimental learning and research prototype."
- **Close with the ambition, or with a limit.**
- **Academic work** is stated precisely, in first person, with no exaggeration: "I demonstrated zero-shot perceptual and kinematic transfer from…"
- `##` headings only when the page has distinct parts.
- Frontmatter `status` is a factual state: `Live on web, iOS and Android`, `Experimental`, `Semester project · ETH Multi-Scale Robotics Lab · 2025`.

## Titles and descriptions

- **Titles** are sentence case. Notes are a plain statement or a first-person claim: "Coding is not fun anymore", "I changed my mind about online age verification.", "GPT-6 Astra is crazy good at CAD and simulation". Projects use the project's name.
- **Descriptions** are one or two plain sentences that give the arc, in first person for notes: "I used to dislike online age verification. I still kind of do, but I get it now." Never empty (an empty description fails the build).

## Links

- Link his own projects and notes with wiki links on first mention: `[[projects/pk-spot|PK Spot]]`, `[[notes/digital-garden|…]]`. Only link entries that are already published, or the build fails.
- Put external links inline on the natural phrase: "a [Struthless YouTube video on "The brainrot apocalypse"](…)". Avoid "click here" and bare URLs.

## Spelling and mechanics

- He is Swiss and writes in English. Project pages have used British spelling (behaviour, colourful, stabilise) and notes are mixed. Pick one spelling within a page and stay with it.
- Fix real typos. Do not copy the mistakes in unpublished drafts.
- **Never use dashes in running text.** No em dashes (—), no en dashes (–), and no spaced hyphen used as a dash ( - ). Use a comma, colon, semicolon, parentheses or a new sentence instead. A dash may appear only as a bullet marker in a list, or as a hyphen inside a word: compounds and made-up words such as "tilt-rotor", "safety-by-design", "over-eager". Ranges also use a plain hyphen, as in "13-15".

## Do not

- Invent experiences, feelings, opinions, quotes, dates, numbers, people or results. If the piece needs his view or a fact you do not have, write a visible line such as `TODO(lukas): what made you pick ROS 2 over…?` and continue.
- Write like a press release or a listicle: no bullet-point notes, no bold-heavy text, no "In conclusion".
- Use dashes as punctuation in sentences (see Spelling and mechanics).
- Use AI tells: "not just X, but Y", groups of three for rhythm, "delve", "tapestry", "testament", "landscape", "journey", "game-changer", "seamless", "robust", "leverage", "Here's the thing", "In today's fast-paced world", inflated significance, a closing line that sums it all up.
- Polish the voice flat. A slightly rough, honest sentence is closer to him than a smooth generic one.

## Exemplars

Read the two closest to what you are writing. They are in `src/content/entries/`.

| Kind | File | Why |
| --- | --- | --- |
| Note | `coding-is-not-fun-anymore.md` | Reflective note, the strongest example of his voice |
| Note | `changed-mind-age-verification.md` | Opinion grounded in building PK Spot, ends with a P.S. |
| Note | `gpt-6-astra-for-cad-and-sim.md` | Project story with an image and a video, states the limits |
| Note | `digital-garden.md` | Short, personal, sign-off |
| Project | `aviz.md` | Personal project in progress, with a `##` section |
| Project | `aegis.md` | Origin story and a careful statement of its limits |
| Project | `deep-learning-blocks.md` | Shipped product: what it is, the idea, the ambition |
| Project | `relative-imitation-learning-uav.md` | Academic work, precise and short |
