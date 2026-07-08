---
tags: [fable-reboot, handover, plain-language]
status: reference
---
# Handover Explainer — What Is This Project, In Plain English

Read this first. It assumes zero prior context. Technical detail comes after, once the shape of the thing is clear.

## 1. The one-sentence version

This project takes a 2019 PhD thesis and asks: **"If we redid this research today, with 2026 AI tools, would we get a better answer — and can we prove it, not just claim it?"**

## 2. What was the original 2019 thesis about?

Felipe's PhD thesis (Université de Lorraine) tackled a real, boring, expensive problem: **big projects (oil & gas construction, etc.) blow their budgets and schedules, and companies want to predict that before it happens.**

His approach, in plain terms:
- He built a **checklist/maturity model** ("IB2M") — 36 questions across a few categories — that scores how well-organized a project is.
- He fed that score, plus known "drift factors" (things like "bad handover between teams," "unclear requirements"), into a **Bayesian Network** — a diagram-based statistical model where a human expert draws the causal arrows and the data fills in the probabilities.
- The model outputs a probability like "there's a 60% chance this project overruns cost by 10-100%."
- Selling point: it's **auditable** — you can literally look at the diagram and see why it predicted what it predicted. That matters because managers won't trust (or act on) a black box.

He did similar "expert-knowledge + sparse-data + explainable-model" work in three other areas too (leveraged ETF investing, green supply-chain sourcing, agile transformation) — same recipe, different domain.

## 3. Why redo it in 2026?

In 2019, the tools were limited: no cheap large language models, no cheap simulation at scale, no agent frameworks. So "Bayesian Network built by hand" was the *best available* choice, not necessarily the *right* choice in some absolute sense.

2026 has: powerful LLMs, cheap simulation, tools that can auto-discover causal structure instead of a human hand-drawing it, evolutionary search that can invent new algorithms instead of picking from a known list.

**So the reboot's question is not "how do we modernize the old model," it's "if we throw out the old solution and keep only the old *goal*, what would we build today — and does it actually do better, with evidence?"**

## 4. The non-negotiable rules (these don't change, no matter the technique)

Whatever new system gets built, it must still be:
1. **White-box** — a human can open it up and see why it made a call. No unaccountable black boxes making the final decision.
2. **Causal, not just correlational** — it should answer "what happens if we change X," not just "X and Y tend to move together."
3. **Honest about uncertainty** — if it says "70% chance," that number should be *trustworthy*, not made up.
4. **Uses expert knowledge, not just data** — there's never enough real project data, so human expertise is treated as valuable signal, not noise.
5. **Humans stay in charge** — the AI proposes, a human decides. Always.
6. **Must beat the 2019 baseline, or admit it doesn't** — "we tried, and the old method actually still wins" is an acceptable, honest result. Not everything has to be a win.

## 5. The four "programs" (mini-projects) inside this reboot

Same underlying goal, four different domains it's tested on:

| # | Program | Plain description |
|---|---|---|
| P1 | Causal Performance Engine | The core one — predict project cost/schedule overruns (the original thesis topic) |
| P2 | Agentic PM Native | Can AI agents actually run parts of project management, not just predict outcomes? |
| P3 | Adaptive Leverage Lab | Same "expert rule + sparse data" pattern, applied to leveraged ETF investing strategy |
| P4 | Living Supply Graph | Same pattern applied to green/resilient supply-chain sourcing decisions |

## 6. What actually exists right now (as of 2026-07-05)

Two folders matter:

- **`Fable Tesis/`** (this top folder) — the *plan*. Numbered files 00–09 lay out the mission, rules, and roadmap. This is "the instructions," not the working code.
- **`Fable Tesis/reboot/`** — the *actual working repository* (its own git repo, Python) where code, experiments, and results live. This is where the real work happens.

**Progress so far ("Sprint 0" — basically the setup phase):**
- Built simulators: a fake-but-realistic stock market generator, and a fake-but-realistic "portfolio of projects" generator, both tested and validated.
- Re-implemented the 2019 thesis's own models in code, so we have a *real, working copy* of the 2019 baseline to compare against (not just numbers from the thesis text).
- Found real problems with the 2019 thesis's own data and claims while re-checking it:
  - The thesis says "720 events from 15 projects," but the actual spreadsheet only has 521 events from 12 projects.
  - The thesis says there were no negative-cost entries; the spreadsheet has 53 of them.
  - The thesis's impressive "90%+ accuracy" numbers likely benefited from a statistical mistake (data leakage: one project — Pazflor — makes up 55% of all data, and it wasn't kept separate between training and testing, which artificially inflates the score).
- So one of the reboot's early findings is: **the original results were probably somewhat oversold, and now we can say precisely by how much.**
- Built a working "evolutionary algorithm lab" — a system where an AI (Claude, running inside a coding session — no external API calls, so no extra cost) proposes candidate algorithms, they get tested automatically, and the best ones survive. This is the "let AI invent new methods" part.
- A thesis-director-style review was done on this work, and corrections were made (mainly: **don't claim "2026 wins" until the statistics can actually support that claim** — the real project dataset is small, about 20 projects, so any comparison needs proper confidence intervals, not a single lucky number).

**What's NOT done yet:** the actual "let's build the 2026 replacement and see if it beats 2019" step (Sprint 1). Right now we have: the goal, the rules, the baseline (old method, faithfully reproduced), and the lab equipment. The *new* candidate models haven't been built and scored yet.

## 7. Key vocabulary a newcomer needs

- **Baseline (B1, B4, etc.)** — the 2019 method's numbers, frozen as the target to beat.
- **Drift factor** — a named reason a project goes wrong (e.g. poor handover), used by experts to structure the old Bayesian Network.
- **Calibration** — whether a model's confidence matches reality (if it says "70% chance" a hundred times, does it happen ~70 times?).
- **Data leakage** — when information from the test set accidentally influences training, making a model look better than it really is. This is the flaw found in the 2019 accuracy numbers.
- **Sim-to-real gap** — since most testing happens on simulated fake data (because real data is scarce), this measures how much results might change when applied to genuine real-world data.
- **"2019 holds" / "2026 dominates" / "frontier trade-off"** — the three allowed verdicts for any comparison. No vague "it's better" claims — one of these three, backed by numbers.

## 8. Where to look next, concretely

- Start with `Fable Tesis/README.md` (the folder guide) and `01_Thesis_Objective_Restated.md` (the goal in plain terms) — both in this top folder.
- Then open `reboot/README.md` and `reboot/REBOOT_SCORECARD.md` — this scorecard is the single "current status" table: what's proven, what's pending, verdicts so far.
- `reboot/DECISION_LOG.md` has every important decision and why it was made — useful if something looks arbitrary.
- `reboot/docs/GLOSSARY.md` and `reboot/docs/THREATS_TO_VALIDITY.md` exist specifically to help a newcomer (or a skeptical reviewer) understand terms and honestly assess how much to trust the results.
- The full original 2019 thesis text is in `thesis Felipe Sanchez Garzon.md` in this same top folder, if you need to check a specific original claim.

## 9. The honest bottom line

This is not "we already beat the old thesis." It's: **"we rebuilt the old method faithfully, found it was slightly less impressive than advertised, built the tools to fairly test 2026 methods against it, and are about to run that actual competition."** Anyone taking this over should treat the scorecard's "pending" rows as the real next task.
