# Receipt: Skill A/B Benchmark vs. Plain Models (2026-12-30)

Most AI skill repositories claim every skill helps and never test them against the bare model.
On 2026-12-30 we ran an A/B benchmark across 274 clean sessions to find out which of our own
skills actually beat plain Claude, and which ones the current models had already caught up to.

## Method

- **Setup:** Small self-contained projects with hidden faults nobody mentions and an ordinary user
  request. Same model, same files, clean temp directory with zero project rules.
- **Arms:** Plain model (no skill) vs. the exact same prompt with one skill available.
- **Sample size:** Six runs per side for primary skills (two runs where marked `*`). Two runs was
  too noisy: plain Claude moved by 2 points between rounds on two-run checks.
- **Grading:** Deterministic scripts settled everything checkable by code; an independent grader
  never told about skills scored the rest (and saw only rendered screenshots for page checks).
- **Holdout discipline:** Faults for the final merged page skill were authored by a separate
  session that had never seen the skill, so tuning pages stayed separate from test pages.

## Result 1: 14 individual skills (274 sessions, skill asked for by name)

Checks passed out of total possible checks:

| Skill | Mid-tier model (plain vs. with skill) | Small model (plain vs. with skill) | Verdict |
|---|---|---|---|
| `common-sense` | 22/36 -> **36/36** | 16/36 -> 15/36 | **Keep.** Huge gain on mid-tier; small model needs explicit command-first steps |
| `clarity-gate` | 22/36 -> **32/36** | 16/36 -> **23/36** | **Keep** as no-browser fallback, or fold into `common-sense` |
| Screenshot capture (`look`) | 22/36 -> **27/36** | 16/36 -> **24/36** | **Keep.** Caught phone layout overflow 6/6 vs. 0/6 |
| Page UX walk | 22/36 -> **28/36** | 16/36 -> **23/36** | **Keep / merge** with the page-check family |
| `friction-audit` | 38/42 -> 41/42 | 14/42 -> **33/42** | **Keep.** Forced small models to check old rules against live code instead of preserving dead rules |
| Copy headline pass | 22/30 -> 28/30 | 5/10* -> 5/10* | **Narrow.** Almost all gain came from one concrete check (price near headline) at 12x latency |
| 8 process / audit skills (`definition-of-done`*, `session-closeout`*, plus 6 internal audit skills) | Tied plain model | Tied plain model | **Do not market on toy tasks.** Small tasks are too easy to prove value; only real multi-step/production work tests them |

**Top-tier frontier model (un-named, 1 run each across the initial 14):** Plain model already
passed **69 of 75** checks; no individual prose skill beat it by more than 1 point on those
small fixtures.

## Result 2: What DOES beat even the top-tier frontier model

When we combined the winning page checks into a single command-first workflow (one command runs
first and prints exact fill-in checklists against real phone/desktop captures) and tested it on
three holdout pages with 6 hidden faults each:

| Model tier | Plain | Named | Un-named (auto-triggered) |
|---|---|---|---|
| Small model | 0/54 | **47/54** | **29/36** |
| Mid-tier model | 15/54 | **54/54** | **36/36** |
| Top-tier frontier model | 16/36 | **36/36** | **36/36** |

On five real small-business websites (compared against real stranger complaints), the same
command-first workflow named roughly twice as many real visitor complaints (`19/39` vs `7/39` on
the small model; `17/39` vs `8/39` on the mid-tier model).

## The rule this proved

**A skill earns its place when it makes the agent do something it skips.**
- Run a command that captures real screenshots.
- Spawn truly isolated readers who have never seen your code.
- Check an old rule against the live codebase before keeping it.
- Verify a hash-bound receipt or a deterministic diff.

Telling a modern model to "be careful" or "use your own material" changes almost nothing.

## Honest limits of this receipt

- We wrote the test fixtures and skills ourselves (mitigated on the holdout set by having an
  unbriefed session author the faults).
- "Tied plain Claude" on small single-file fixtures does not prove `definition-of-done` or
  `session-closeout` is useless on a large multi-repo codebase; it proves we must test skills on
  hard, realistic failure modes and retire any skill that still ties.
- We will re-run this benchmark as models upgrade and log retirements in [LOG.md](../../LOG.md).

---

Provenance: summarized from private A/B benchmark runs on 2026-12-30; anonymized and published at github.com/Traviseric/best-practices.

Next: `philosophy/every-rule-earns-its-keep-or-dies.md`.
