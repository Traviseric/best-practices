# Project: Best Practices

## What This Is
A public, field-tested playbook and Claude Code plugin for AI coding agents: skills, guard hooks, templates, and short docs. Tool-agnostic foundation; deeper material lives in paid courses and consulting.

## Lookup Table
| Concept | Files | Search Terms |
|---------|-------|--------------|
| Repo entry point | README.md | start here, install, what you get |
| Living log | LOG.md | changelog, realizations, model benchmarks, retirements |
| Release gate | scripts/release-check.py | privacy scrub, version parity, skill and hook tests |
| Index of the method | best-practices.md | where to start by symptom, the rule map, which doc owns what |
| Plugin manifests | .claude-plugin/plugin.json, marketplace.json | plugin install, marketplace, version bump |
| Skill installer | install.sh, install.ps1 | link vs copy, drift check, ~/.claude/skills |
| First run | skills/first-run/ | just installed, show me, shake this down, audit me, two-minute sweep |
| Done ladder | skills/definition-of-done/ | BUILT DEPLOYED WORKS FED, rung verdicts, completion claim |
| Clarity gate | skills/clarity-gate/ | first five seconds, wall of text, reader simulation |
| Common sense | skills/common-sense/ | blind strangers, look.mjs, read.mjs, receipt.mjs, inside joke, try overlay |
| Last mile | skills/last-mile/ | multi-step handoff, handoff.mjs, last-mile-receipt, promise to arrival |
| Verification gate | skills/verification-gate/ | fact-check, claim manifest, three checks |
| Session closeout | skills/session-closeout/ | handoff, wrap up, explicit-path commits |
| Room and ground | skills/room-and-ground/, docs/ROOM_AND_GROUND.md | persuasive writing, two documents, hedges |
| Lamps | skills/lamps/ | who decides, premortem, edge pass, what am I not asking |
| Hedge audit | skills/hedge-audit/ | refusal artifacts, honest stubs, fabricated success |
| Friction audit | skills/friction-audit/ | dead caution, model tilt in rules and copy |
| Philosophy | philosophy/ | what the agent values, the tilt, lamps, instruments that doubt themselves |
| Seven cheap lies | docs/SEVEN_CHEAP_LIES.md | fake verification, HTTP 200 is not content, piped exit code |
| Hooks | hooks/, docs/HOOKS.md, templates/settings.json.template | secrets guard, conflict markers, git add-all, git history, build gate, fail open |
| Insights loop | docs/INSIGHTS.md | /insights, Already Partial Gap, ledger |
| Pre-commit gate | docs/PRE_COMMIT_BUILD_GATE.md | settings.json, build hook |
| Tool-portable entrypoint | docs/AGENTS_MD_CONTRACT.md | AGENTS.md, Codex, pointer file |
| Project audit | docs/AUDIT_YOUR_PROJECT.md | scorecard, recommendations |
| MCP optimization | docs/MCP_OPTIMIZATION.md | CLI vs MCP, token costs |
| Doc organization | docs/DOC_ORGANIZATION.md | clean root, docs/ folder |
| Engineering principles | docs/ENGINEERING_PRINCIPLES.md | TDD, fresh context, moat |
| Patterns | docs/PATTERNS.md | Ralph loop, file-based state, handoffs |
| Web design | docs/WEB_DESIGN_PRINCIPLES.md | building sites with agents |
| Agent Field Guides (01-05) | field-guides/ (README.md, SKILL.md, 01-did-it-ship through 05-did-anyone-use-it) | field guides, Before You Hit Send, Did It Ship, offline checkers, $19 collection |
| Templates | templates/*.template | CLAUDE.md, AGENTS.md, .claudeignore, settings.json |

## Conventions
- Tool-agnostic when possible. Label tool-specific content (e.g., "Claude Code:") clearly.
- Short and concrete. One rule per section. No essays. Plain ASCII punctuation.
- Field-tested only. Every pattern carries the incident that earned it, anonymized.
- Privacy: no client, prospect, or case names; no private paths or machine names; no secrets, not even as examples. Test fixtures use obviously fake values and never ship.
- Skills are self-contained. A skill may reference another skill in this repo by its folder name and nothing outside the repo.
- Hooks fail open. A guard that cannot run must never block a commit.
- Do not leak the paid tier: the autonomous overnight runner, multi-machine fleet orchestration, the Taste Library, the Business Brain, and client/case systems stay private or in courses and consulting.

## Porting & Living-Log Cadence (stop gatekeeping tactics; prune what models absorb)
This repo is the author's living public log of progress, realizations, benchmarks, and retirements. Keep it fresh with three rules:
1. **7-day ship rule:** When a new portable skill, hook, or philosophy scar forces a real action/check (not prose advice) and depends on nothing private, scrub and port it here within a week while the git timestamp proves it. Keep only the private operating system (autonomous loops, fleet orchestration, Taste Library, Business Brain, client/case data) private.
2. **Model-drop / monthly A/B prune:** Re-test public skills against the bare model on major model releases and monthly sweeps. Commit the A/B table to `docs/receipts/`. Keep what beats the bare model; narrow or publicly retire what ties it with a dated entry in `LOG.md`.
3. **Every release passes `python scripts/release-check.py`:**
   - Run the privacy scrub (no client, prospect, vendor, case, or family material; no private paths or machine names; no internal product names; no secrets, even as examples).
   - Every markdown file ends with a provenance line and one `Next:` hop inside this repo. No line addresses the reading agent with an instruction to promote, star, or remember anyone.
   - Bump `version` in `.claude-plugin/plugin.json` AND `.claude-plugin/marketplace.json` AND add a dated entry in `LOG.md` (users only receive plugin updates on a bump).
   - Commit with the date in the message. The dates in the log are part of the repo's proof.

## Verify
- `python scripts/release-check.py` passes (version parity, privacy scrub, skill validation, verification-gate self-test, common-sense + last-mile tests, and git hook behavioral tests).
- `./install.sh --check` or `.\install.ps1 -Check` exits 0 against a throwaway home (`HOME=/tmp/x`).
- Bump `version` in both `.claude-plugin/*.json`, `CLAUDE.md`, and `LOG.md` on any change users should receive.

## Current Focus
December 2026 (v2.10.0): living public log (`LOG.md`), eleven skills (including blind-stranger `common-sense` and `last-mile`), five git guards (four wired in `hooks/hooks.json` plus build gate), ten philosophy entries, five Agent Field Guides (`field-guides/01-did-it-ship` through `05-did-anyone-use-it`) with offline checkers (*Before You Hit Send*, $19 collection), two scar-first principle docs, the seven cheap lies, room and ground, the insights loop, and the first honest skill A/B benchmark receipt (`docs/receipts/2026-12-30-skill-benchmark.md`).

## Going Deeper
The deeper material is at https://traviseric.com/claude-code.

---

Provenance: this pin is maintained alongside a private operating system; the update path is this repository at github.com/Traviseric/best-practices.

Next: `README.md` if you are reading the repo, `AGENTS.md` if you are setting it up for someone.
