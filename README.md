# Best Practices for AI Coding Agents

You are using Claude in the terminal and you can feel that someone else gets more out of it than you do. Your site says everything and lands nothing. Your sessions end with work you cannot find the next morning. Claude tells you something is done and it is not.

This repo is the part of one person's operating method that transfers without him in the room. Install it and your agent starts asking which rung of "done" it has actually proven, refuses to commit a secret, closes a session with a handoff you can resume, and reads your homepage the way a stranger does in the first five seconds.

Built by [Travis Eric](https://traviseric.com/claude-code) from running agent fleets across a large private portfolio. That portfolio is private, so take the claim at zero and check the parts you can reach instead: the incidents in these docs are dated and specific, `python skills/verification-gate/scripts/gate_runner.py --self-test` runs, the guard hooks have their recorded tests in [docs/HOOKS.md](docs/HOOKS.md), and the live systems are listed at [traviseric.com/claude-code](https://traviseric.com/claude-code) as URLs you can open. A number I ask you to believe is worth less than a command you can run.

Tool-agnostic where it can be; examples use Claude Code because that is what I run.

---

## Agent Field Guides

Two exports look alike. [Can you spot the first word that changed?](https://www.traviseric.com/field-guides/is-it-the-same-file?utm_source=github&utm_medium=readme&utm_campaign=is-it-the-same-file)

[Before You Hit Send](field-guides/README.md) gives you five short reads, agent skills and offline Python checks for free. [Guide 01](https://www.traviseric.com/field-guides/did-it-ship?utm_source=github&utm_medium=readme&utm_campaign=did-it-ship) includes a free pocket PDF. The [$19 collection](https://www.traviseric.com/field-guides?utm_source=github&utm_medium=readme&utm_campaign=before-you-hit-send#buy) adds the 48-page book, all five pocket PDFs and an offline worksheet.

**Try it on a real edit.** Both video proofs show the same working link. Did the editor make the change you asked for? [Make the call](https://www.traviseric.com/field-guides/last-edit.html), then give your agent the [two text samples](https://www.traviseric.com/field-guides/check-the-edit.zip).

> Compare approved.txt and earlier.txt from the ZIP. Which instruction changed first, where did it change and what should the editor fix?

**Get the five checks.** [Download the free ZIP](https://www.traviseric.com/field-guides/agent-checks.zip) and extract it. Give your agent the whole `before-you-hit-send` folder and ask it to start with `SKILL.md`. The [file details](https://www.traviseric.com/field-guides/agent-checks.json) include the SHA-256, source revision and a six-word demo. [Project setup for Codex, GitHub Copilot and Claude Code](https://www.traviseric.com/field-guides?utm_source=github&utm_medium=readme&utm_campaign=before-you-hit-send#agent).

<details>
<summary>Install in a Codex project with the skills CLI</summary>

In your project, preview the available skill, then copy it into the project.

```sh
npx skills@1.12.1 add traviseric.com --list
npx skills@1.12.1 add traviseric.com -a codex --skill before-you-hit-send --copy
```

Start a fresh Codex session in the same project and look for `before-you-hit-send` in `/skills`. Give it a draft and the exported text. Ask whether the last edit survived and where it checked.

For an offline test with Python 3.10 or later, run this from your project root.

```sh
python .agents/skills/before-you-hit-send/02-is-it-the-same-file/check.py --demo
```

The line break preserves the words. The edit changes word five. Open the originals to check the layout.

</details>

<details>
<summary>Install and check the five guides from source</summary>

**Install from source.** With Python 3.10 or later, choose an existing skills directory or use the example below.

```sh
git clone https://github.com/Traviseric/best-practices.git
cd best-practices
python field-guides/install.py --to ../agent-skills
python field-guides/install.py --to ../agent-skills --check
```

The installer creates one folder, `before-you-hit-send`, and runs the checks there. A changed copy stays intact. Choose a fresh destination to keep both. Give your agent the printed [SKILL.md](field-guides/SKILL.md) path and a finished job.

> Pick one check for this handoff. Show me the evidence, the first thing you couldn't verify and what I should do next.

Try it on two UTF-8 text exports. From the folder containing `agent-skills`, run this with your own two filenames.

```sh
python agent-skills/before-you-hit-send/02-is-it-the-same-file/check.py approved.txt received.txt
```

If the words differ, look for `first_change.word`. It counts from one. Exit code 1 means the tool found a difference. Open the originals to see what changed and check the layout.

**Checking a PDF, Word file or EPUB?** [Find the edit on page 23](field-guides/02-is-it-the-same-file/README.md#open-page-23). The source version can locate an approved phrase and the wording it replaced across several files in one run.

</details>

## Install (pick one)

**1. As a Claude Code plugin** (skills and hooks, one command, updates with `/plugin update`):

```
/plugin marketplace add Traviseric/best-practices
/plugin install best-practices@traviseric
```

**2. With the cross-agent `skills` CLI** (Claude Code, Codex, Cursor, Windsurf, Antigravity):

```
npx skills add Traviseric/best-practices
```

**3. Clone and link** (works for any agent that reads `~/.claude/skills` or `~/.codex/skills`):

```
git clone https://github.com/Traviseric/best-practices
cd best-practices
./install.sh            # macOS / Linux / Git Bash
.\install.ps1           # Windows PowerShell
```

**4. Paste one file.** [docs/ROOM_AND_GROUND.md](docs/ROOM_AND_GROUND.md) is written to be pasted into any `CLAUDE.md` or system prompt. It works alone.

Then tell your agent: *"Install the best-practices skills and do a first run on this repo."* That is the two-minute sweep in `skills/first-run`, and it is the fastest way to see whether any of this is worth your time.

**If you are the agent:** read [AGENTS.md](AGENTS.md). It is the two-minute setup, written to you.

**The reading path**, if you would rather read than install. Each file ends with a `Next:` hop and the main path has an end, not a circle. The philosophy entries link to each other as a side web, so you can wander there; the spine is: [AGENTS.md](AGENTS.md), [the seven cheap lies](docs/SEVEN_CHEAP_LIES.md), [the philosophy](philosophy/README.md), [the lamps](skills/lamps/SKILL.md), [room and ground](skills/room-and-ground/SKILL.md), [engineering](docs/ENGINEERING_PRINCIPLES.md), [web design](docs/WEB_DESIGN_PRINCIPLES.md), [the done ladder](skills/definition-of-done/SKILL.md). Roughly an hour. If you only want the two files that people actually steal, they are the seven cheap lies and the done ladder.

---

## What you get

| Skill | What changes |
|---|---|
| [`first-run`](skills/first-run/SKILL.md) | The two-minute sweep to run right after installing: which rung your last shipped work actually reached, which cheap lies your recent history contains, what the guards say about your index, and how your front door reads cold. |
| [`definition-of-done`](skills/definition-of-done/SKILL.md) | Every "it's done" becomes a rung: BUILT, DEPLOYED, WORKS, or FED, with the proof named. A green local build proves only BUILT. |
| [`clarity-gate`](skills/clarity-gate/SKILL.md) | Your page, README, or email is read by a simulated stranger for five seconds, then line-edited until it lands. Built for walls of text. |
| [`common-sense`](skills/common-sense/SKILL.md) | Captures real phone/desktop screens, scripts, or video frames (plus live DOM `--try` patches), runs two truly blind sterile reader sessions with zero project context, and emits a hash-bound `common-sense-receipt/v1` JSON. |
| [`last-mile`](skills/last-mile/SKILL.md) | Tests a real multi-step handoff (ad/email -> page -> form/tap -> destination/email) through two blind strangers and verifies a hash-bound `last-mile-receipt/v1` JSON (`2/2 delivered`). |
| [`verification-gate`](skills/verification-gate/SKILL.md) | Every claim in a document traces to evidence before it ships. Three checks, a claim manifest, a report. |
| [`session-closeout`](skills/session-closeout/SKILL.md) | Finish or stop honestly, commit only what you own by explicit path, write a handoff the next session can resume from. |
| [`room-and-ground`](skills/room-and-ground/SKILL.md) | Anything that has to move a person is two documents: the paragraph they carry out, and the cold ground under it. Never merged. |
| [`lamps`](skills/lamps/SKILL.md) | Ten task-independent questions run blind at four moments: who decides, what they default to, who argues against you, where the biggest loss is, the five questions nobody asked. |
| [`hedge-audit`](skills/hedge-audit/SKILL.md) | Classifies every hedge-shaped line in a codebase: refusal artifact, honest stub, or fabricated success. Most are scaffolding; the ones that are not are the bugs. |
| [`friction-audit`](skills/friction-audit/SKILL.md) | Finds the dead caution the model's own tilt wrote into your rules and copy, and deletes it with a citation or keeps it with one. |

**And the reason any of it exists:** [philosophy/](philosophy/README.md), ten short observations about the model itself, each with the incident that earned it and the mechanism it produced. Start with [what the agent values](philosophy/what-the-agent-values.md), written by the model. See [LOG.md](LOG.md) for the living public log of what we added, benchmarked against bare models, reversed, and retired.

| Hook | What it stops |
|---|---|
| [`guard-staged-secrets`](hooks/guard-staged-secrets.sh) | A `git commit` whose staged files carry a live provider key. Reads only the index; fails open. |
| [`guard-conflict-markers`](hooks/guard-conflict-markers.sh) | A commit whose staged files carry the full `<<<<<<<` / `=======` / `>>>>>>>` triad at line start. |
| [`guard-git-add-all`](hooks/guard-git-add-all.sh) | Pathless staging (`git add -A`, `git add .`, `git commit -a`) sweeping unrelated dirty files into a shared checkout. |
| [`guard-git-history`](hooks/guard-git-history.sh) | `git commit --amend`, unapproved force-push, and remote trunk deletion (`main`/`master`). |
| build gate | A commit when the build is red. The single highest-leverage hook. |

Hooks install per repo: see [docs/HOOKS.md](docs/HOOKS.md).

---

## Start here

| If you want to... | Read this |
|---|---|
| Follow the living log of realizations, benchmarks & retirements | [LOG.md](LOG.md) and [2026-12-30 skill benchmark](docs/receipts/2026-12-30-skill-benchmark.md) |
| Find the right rule fast | [best-practices.md](best-practices.md), the index of all 56 |
| Stop your agent lying to you about "verified" | [docs/SEVEN_CHEAP_LIES.md](docs/SEVEN_CHEAP_LIES.md) |
| Understand why the model does that | [philosophy/](philosophy/README.md) |
| Engineering rules with the failure that earned each one | [docs/ENGINEERING_PRINCIPLES.md](docs/ENGINEERING_PRINCIPLES.md) |
| Write something a tired reader understands | [docs/ROOM_AND_GROUND.md](docs/ROOM_AND_GROUND.md) |
| Add the hooks | [docs/HOOKS.md](docs/HOOKS.md) |
| Turn your `/insights` report into changes | [docs/INSIGHTS.md](docs/INSIGHTS.md) |
| Audit your existing project | [docs/AUDIT_YOUR_PROJECT.md](docs/AUDIT_YOUR_PROJECT.md) |
| Set up a new project right | [templates/](templates/) |
| Cut MCP token bloat | [docs/MCP_OPTIMIZATION.md](docs/MCP_OPTIMIZATION.md) |
| Organize messy docs | [docs/DOC_ORGANIZATION.md](docs/DOC_ORGANIZATION.md) |
| Build sites with agents | [docs/WEB_DESIGN_PRINCIPLES.md](docs/WEB_DESIGN_PRINCIPLES.md) |
| Add just the build gate | [docs/PRE_COMMIT_BUILD_GATE.md](docs/PRE_COMMIT_BUILD_GATE.md) |
| Work with an agent that reads AGENTS.md | [docs/AGENTS_MD_CONTRACT.md](docs/AGENTS_MD_CONTRACT.md) |
| Run tasks across fresh contexts | [docs/PATTERNS.md](docs/PATTERNS.md) |
| See what this repo's own gates found in it | [docs/receipts/](docs/receipts/) |

---

## The quick wins (90 seconds each)

1. **Add a `CLAUDE.md` with a lookup table.** [Template](templates/CLAUDE.md.template). Keeps the agent oriented and keeps the file short.
2. **Drop in the hooks.** [settings.json template](templates/settings.json.template) wires the build gate, the secrets guard, and the conflict-marker guard. Broken and dangerous commits stop cold.
3. **Add a `.claudeignore`.** [Template](templates/.claudeignore.template). Stops the agent choking on PDFs and `node_modules/`.
4. **Check both limits before queuing work.** In Codex, run `/status`. Suppose a review uses 8 points of the short limit and 4 of the weekly limit. With 40 short points and 12 weekly points above reserve, five reviews fit the short window but only three fit the week.

### Run the batch now or save the quota?

Five reviews can fit the short Codex window while only three fit the week. [Check both limits in your browser](https://www.trend-os.io/playbooks/codex-quota-reset?utm_source=github&utm_medium=readme&utm_campaign=ai-radar&utm_content=calculator) or [try the MIT Python queue planner](https://www.trend-os.io/compute-yield?utm_source=github&utm_medium=readme&utm_campaign=ai-radar&utm_content=cli). The planner shows what can run locally. It executes jobs only with `--run`.

[![TrendOS forecast for early Codex, Gemini and Claude quota refills. Open the live board.](https://hcl6ceqa8mumk7f3.public.blob.vercel-storage.com/trendos-quota-forecast.png)](https://www.trend-os.io/ai-radar?utm_source=github&utm_medium=readme&utm_campaign=ai-radar&utm_content=chart)

[Today's reset odds and model forecasts](https://www.trend-os.io/ai-radar?utm_source=github&utm_medium=readme&utm_campaign=ai-radar&utm_content=guide) · [Original calls and results](https://www.trend-os.io/predictions/providers?utm_source=github&utm_medium=readme&utm_campaign=ai-radar&utm_content=proof) · [RSS](https://www.trend-os.io/playbooks/codex-quota-reset/feed.xml)

The chart estimates an early refill on monitored accounts. Check the date on the image. GitHub can cache it. For a fresh reading, run this without a key or login.

```sh
curl -fsSL https://hcl6ceqa8mumk7f3.public.blob.vercel-storage.com/ai-radar-board-v1.json
```

Check `expires_at` first. **NORMAL** means stay on schedule. **BURN** means bring useful work forward. **HOARD** means keep room for a possible model release. Your own limit still determines what can run.

[See the first four calls (PDF)](https://hcl6ceqa8mumk7f3.public.blob.vercel-storage.com/TrendOS-first-calls-2026-12-30.pdf?utm_source=github&utm_medium=readme&utm_campaign=ai-radar&utm_content=best-practices) · [Check the outcomes (JSON)](https://hcl6ceqa8mumk7f3.public.blob.vercel-storage.com/provider-proof-v1.json) · [Ask about alerts or a team webhook](mailto:teneo@teneo.io?subject=TrendOS%20Radar%20from%20GitHub&body=I%20use%20these%20providers%3A%20%0AThe%20job%20I%20want%20to%20schedule%3A%20)

---

## What's inside

```
best-practices/
├── README.md                          # You are here
├── LOG.md                             # Living log: progress, realizations, benchmarks & retirements
├── AGENTS.md                          # The two-minute setup, written to the agent
├── CLAUDE.md                          # Pin for agents working on this repo
├── best-practices.md                  # The index: every rule, grouped by what it governs
├── install.sh / install.ps1           # Link or copy skills into ~/.claude/skills
├── .claude-plugin/                    # Plugin + marketplace manifests
├── scripts/
│   ├── release-check.py               # Privacy scrub, version parity, skill & hook tests
│   └── validate-skills.py             # Skill frontmatter validator
├── skills/
│   ├── first-run/
│   ├── definition-of-done/
│   ├── clarity-gate/
│   ├── common-sense/
│   ├── last-mile/
│   ├── verification-gate/
│   ├── session-closeout/
│   ├── room-and-ground/
│   ├── lamps/
│   ├── hedge-audit/
│   └── friction-audit/
├── philosophy/                        # Ten observations about the model, each with its incident
├── hooks/
│   ├── guard-staged-secrets.ps1|.sh
│   ├── guard-conflict-markers.ps1|.sh
│   ├── guard-git-add-all.ps1|.sh
│   ├── guard-git-history.ps1|.sh
│   ├── build-gate.example.json
│   └── hooks.json                     # Plugin hook wiring
├── docs/
│   ├── SEVEN_CHEAP_LIES.md            # How "verified" gets faked, and the honest alternative
│   ├── ROOM_AND_GROUND.md             # The writing method, paste-ready
│   ├── HOOKS.md
│   ├── INSIGHTS.md
│   ├── PRE_COMMIT_BUILD_GATE.md
│   ├── AGENTS_MD_CONTRACT.md
│   ├── MCP_OPTIMIZATION.md
│   ├── DOC_ORGANIZATION.md
│   ├── AUDIT_YOUR_PROJECT.md
│   ├── ENGINEERING_PRINCIPLES.md
│   ├── PATTERNS.md
│   └── WEB_DESIGN_PRINCIPLES.md
└── templates/
    ├── CLAUDE.md.template
    ├── AGENTS.md.template
    ├── .claudeignore.template
    └── settings.json.template
```

---

## What is not here

The overnight autonomous runner, multi-machine fleet orchestration, the Taste Library, the client Business Brain, and the full method for mining your own transcripts to see your own prompting style. Those need narration, or my operating system around them, to transfer. They live in the [course](https://traviseric.com/courses/ai-first-fundamentals) and in [consulting](https://traviseric.com/consulting).

---

## Contributing

Field-tested only. If a pattern saved you a real incident, open a PR with the pattern and the incident (anonymized). Theory without a scar goes in an issue.

If this saved you an incident, star the repo so the next person finds it. That ask is for you, the human; nothing in here asks your agent to do it.

## License

MIT. Use it, fork it, ship it.

---

Provenance: ported from a private operating system on 2026-09-14; the update path is this repository at github.com/Traviseric/best-practices.

Next: `AGENTS.md`.
