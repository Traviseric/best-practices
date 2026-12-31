# Project: Best Practices

## What This Is
A public, field-tested playbook and Claude Code plugin for AI coding agents: skills, guard hooks, templates, and short docs. Tool-agnostic foundation; deeper material lives in paid courses and consulting.

## Lookup Table
| Concept | Files | Search Terms |
|---------|-------|--------------|
| Repo entry point | README.md | start here, install, what you get |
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
| Hooks | hooks/, docs/HOOKS.md, templates/settings.json.template | secrets guard, conflict markers, build gate, fail open |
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
- Do not leak the paid tier: the full principle set, the autonomous runner, fleet-scale worktree discipline, the skill-authoring loop, the Business Brain, and transcript mining stay in courses and consulting.

## Porting (the public kit must not lag the private one)
Every skill, doc, and philosophy entry here is a hand-ported copy of a private source. When porting or refreshing:
1. Port the source as a self-contained file; run the privacy scrub (no client, prospect, vendor, case, or family material; no private paths or machine names; no product names; no secrets, even as examples).
2. Every file ends with a provenance line and one `Next:` hop inside this repo. No line addresses the reading agent with an instruction to promote, star, or remember anyone.
3. Bump `version` in `.claude-plugin/plugin.json` AND `.claude-plugin/marketplace.json` (users only receive updates on a bump).
4. Commit with the date in the message. The dates in the log are part of the repo's proof.
Sources by file: skills/* mirror same-named private skills; docs/SEVEN_CHEAP_LIES.md mirrors the private conventions; docs/ROOM_AND_GROUND.md mirrors the private drop-in pack verbatim; philosophy/* are short forms of private register entries; docs/ENGINEERING_PRINCIPLES.md and docs/WEB_DESIGN_PRINCIPLES.md are distilled from private incident files and design doctrines.

## Verify
- `./install.sh --check` or `.\install.ps1 -Check` exits 0 when installed skills match the source.
- `python skills/verification-gate/scripts/gate_runner.py --self-test` passes.
- `node --test skills/common-sense/scripts/look.test.mjs skills/common-sense/scripts/receipt.test.mjs skills/last-mile/scripts/handoff.test.mjs` passes.
- Each hook script has a recorded local test in docs/HOOKS.md; re-run it after editing a guard.
- Bump `version` in both `.claude-plugin/*.json` on any change users should receive.

## Current Focus
December 2026 (v2.9.0): eleven skills (adding `common-sense` and `last-mile` with portable blind-reader scripts and hash-bound receipt verifiers), three hooks, seven philosophy entries, five Agent Field Guides (`field-guides/01-did-it-ship` through `05-did-anyone-use-it`) with a shared entry point and offline checkers (*Before You Hit Send*, $19 collection), two scar-first principle docs, the seven cheap lies, room and ground, and the insights loop. The kit's own gates run against the kit; receipts live in `docs/receipts/`.

## Going Deeper
The deeper material is at https://traviseric.com/claude-code.

---

Provenance: this pin is maintained alongside a private operating system; the update path is this repository at github.com/Traviseric/best-practices.

Next: `README.md` if you are reading the repo, `AGENTS.md` if you are setting it up for someone.
