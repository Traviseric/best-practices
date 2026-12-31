# Living Log: Progress, Realizations, Benchmarks & Retirements

This repository is not a frozen book of best practices. AI models change every few months. Rules
that saved a real incident in September can become dead weight by December, while structural gaps
(context blindness, unverified boundaries, silent mocks) keep biting even on frontier models.

This log records what changed in our operating system as we learned it: what we shipped, what we
tested against the bare model, what we reversed, and what we retired. Every entry is dated and
points to a checkable artifact in this repo.

---

## 2026-12-30 (v2.10.0) -- Stop gatekeeping tactics; benchmark and retire what models absorb

**Realization.** Holding back tactics and prose checklists for later courses is a losing game:
models improve faster than courses ship, and half of what you hoard gets absorbed into the base
model anyway. The real leverage is shipping portable mechanisms while the git timestamp proves
you built them, publishing the A/B numbers (including what failed), and keeping the autonomous
operating system around them private.

**What we tested (274 sessions, A/B vs. plain models).** Full table in
[docs/receipts/2026-12-30-skill-benchmark.md](docs/receipts/2026-12-30-skill-benchmark.md).
- Skills that **force an action the model skips** (take real phone/desktop screenshots, spawn two
  memory-wiped strangers, check old rules against live code) delivered large, repeatable gains.
  A single merged page-check workflow moved even the top model from `16/36` to `36/36` and a small
  model from `0/54` to `47/54`.
- **8 of 14 tested skills tied plain Claude** on small self-contained tasks. Pure prose advice
  ("be careful", "use your own material") added zero measurable lift.
- `friction-audit` beat a small model `33/42` vs `14/42` specifically by deleting obsolete rules
  after checking them against the code.

**What shipped in v2.10.0:**
- Added this living log (`LOG.md`) and the repeatable release gate (`scripts/release-check.py`).
- Added three new philosophy entries earned between September and December:
  - [philosophy/a-whole-draft-never-converges-against-a-critic.md](philosophy/a-whole-draft-never-converges-against-a-critic.md)
  - [philosophy/the-silent-seam.md](philosophy/the-silent-seam.md)
  - [philosophy/every-rule-earns-its-keep-or-dies.md](philosophy/every-rule-earns-its-keep-or-dies.md)
- Added two more zero-dependency Git guard hooks (`.sh` + `.ps1`, fail-open, tested in `docs/HOOKS.md`):
  - `hooks/guard-git-add-all` (blocks `git add -A`, `git add .`, `git commit -a` in shared repos)
  - `hooks/guard-git-history` (blocks `git commit --amend`, unapproved force-push, and trunk deletion)
- Published the first skill A/B benchmark receipt: [docs/receipts/2026-12-30-skill-benchmark.md](docs/receipts/2026-12-30-skill-benchmark.md).

**What we reversed / updated:**
- **Worktrees by default -> main by default.** In September we treated worktrees as the default
  for parallel work. By October, stale worktrees filled local disks and left unlanded branches
  everywhere. Updated [docs/PATTERNS.md](docs/PATTERNS.md) Rule 4: work on `main` in small
  explicit-path commits by default; open a worktree only when two sessions collide on the same
  files, and remove it the same session.
- **200K context framing -> living note.** Updated [docs/PATTERNS.md](docs/PATTERNS.md) Rule 1
  and [docs/MCP_OPTIMIZATION.md](docs/MCP_OPTIMIZATION.md) Rule 1 for larger context windows and
  deferred tool loading while keeping the core rules (fresh sessions per task; CLI before MCP).

---

## 2026-12-30 (v2.9.0) -- Executable blind-stranger checks (`common-sense` + `last-mile`)

**Realization.** An agent that just read your code, plans, and notes cannot pretend to be a
stranger. Even when told to "act like a new user," it fills in the missing setup from memory --
like telling only the punchline ("And there goes the pizza") without mentioning the three dogs.
And a page that makes sense alone still breaks across the seam between the promise (ad, email,
button) and what arrives on the other side.

**What shipped:**
- `skills/common-sense`: captures real phone/desktop screenshots, scripts, or video frames (plus
  live `--try` DOM overlays before touching code), spawns two sterile isolated reader sessions
  with stripped env and zero project context, and emits hash-bound `common-sense-receipt/v1` JSON.
- `skills/last-mile`: captures a multi-step `hops.json` journey (promise -> action -> arrival),
  runs two blind strangers over only those artifacts, and verifies `2/2 delivered` receipts.

---

## 2026-12-16 (v2.6.0) -- Agent Field Guides ("Before You Hit Send")

**Realization.** Principles alone are too abstract for a first five-minute test. People trust a
check the moment they can run it offline on two files and see it catch a real discrepancy.

**What shipped:**
- Five short field guides (`field-guides/01-did-it-ship` through `05-did-anyone-use-it`) paired
  with offline Python checkers (`check.py --self-test` / `--demo`) and a standalone installer.

---

## 2026-09-14 (v2.1.0 - v2.5.0) -- The scar-first rewrite and plugin kit

**Realization.** Generic best-practice checklists get skimmed and ignored. Rules stated as the
exact failure the agent would have committed, backed by hooks that deny objectively broken
commits, change behavior in under five minutes.

**What shipped:**
- Plugin manifests (`.claude-plugin/`), installers (`install.sh` / `install.ps1`), seven short
  philosophy entries (`philosophy/`), `docs/SEVEN_CHEAP_LIES.md`, `docs/ROOM_AND_GROUND.md`,
  scar-first `docs/ENGINEERING_PRINCIPLES.md` and `docs/WEB_DESIGN_PRINCIPLES.md`, commit guards
  for secrets and conflict markers, and the initial nine skills (`first-run`, `definition-of-done`,
  `clarity-gate`, `verification-gate`, `session-closeout`, `room-and-ground`, `lamps`,
  `hedge-audit`, `friction-audit`).
- First self-verification receipts recorded in `docs/receipts/2026-09-14-*.md`.

---

## 2026-06-10 (v1.0.0) -- First public repository

**What shipped:**
- Initial 10 engineering principles, `CLAUDE.md` and `.claudeignore` templates, pre-commit build
  gate pattern, and `AGENTS.md` contract.

---

## Retirement & Update Policy

1. **7-day ship rule:** When a new portable skill, hook, or scar forces a real check and needs
   none of our private infrastructure, scrub and publish it here within a week.
2. **Model-drop benchmark:** Re-test skills against the bare model on major model releases and
   monthly sweeps. Keep what beats the bare model; narrow or publicly retire what ties it.
3. **Every bump leaves a receipt:** Run `python scripts/release-check.py` before bumping
   `.claude-plugin/*.json`, and record the change right here.

---

Provenance: living public changelog maintained alongside a private operating system; the update path is this repository at github.com/Traviseric/best-practices.

Next: `docs/receipts/2026-12-30-skill-benchmark.md`.
