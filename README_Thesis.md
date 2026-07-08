---
tags: [fable-reboot, meta, claude-project-seed]
status: seed
---
# 6 — Fable Thesis Reboot (Claude Project Seed)

**Purpose:** This folder is a self-contained knowledge pack that seeds a future Claude project (Claude Fable/Mythos-tier models) whose mission is to **re-execute the thesis objective from scratch with 2026 state-of-the-art AI** — not to modernize the 2019 methods, but to ask: *if a frontier AI system were handed this research objective today, with full freedom of technique, what would it build?*

It extends the vault's core question one level deeper. Folders 3–5 ask *"what if I applied modern AI to my past work?"* This folder asks *"what if modern AI **was the researcher**?"* — including letting it **evolve new ML algorithms** rather than selecting from the existing menu.

## How to use this folder

1. **As a Claude Project:** upload every file in this folder as project knowledge, and paste the contents of [[00_MASTER_PROMPT]] as the project's custom instructions.
2. **As a Claude Code / Agent SDK workspace:** point the agent at this folder; `00_MASTER_PROMPT.md` is the system prompt, the rest is grounding context.
3. The wider vault (folders 1–5) is the *ancestral record*: baselines to beat, constraints to respect, and the philosophical spine. This folder references it via wikilinks but never replaces it.

## File map

| File | Role |
|---|---|
| [[00_MASTER_PROMPT]] | The system prompt for the future Claude project — persona, mission, non-negotiables, operating loop |
| [[01_Thesis_Objective_Restated]] | The 2019 thesis objective restated technology-free, as a 2026 problem statement |
| [[02_SOTA_Capability_Map]] | Map of 2026 frontier capabilities onto each thesis need, versus the 2019 solution |
| [[03_Algorithm_Evolution_Lab]] | The core novelty: an evolutionary program-search lab for discovering *new* algorithms, not just applying known ones |
| [[04_Program_1_Causal_Performance_Engine]] | Rebooted workstream: PMMM + causal prediction |
| [[05_Program_2_Agentic_PM_Native]] | Rebooted workstream: agentic project management |
| [[06_Program_3_Adaptive_Leverage_Lab]] | Rebooted workstream: leveraged-ETF policy discovery |
| [[07_Program_4_Living_Supply_Graph]] | Rebooted workstream: green supply-chain resilience |
| [[08_Evaluation_and_Benchmarks]] | How the reboot proves it beats the 2019 baselines — metrics, ablations, red-teaming |
| [[09_Roadmap_First_Sprints]] | Sprint-zero plan and sequencing for the Claude project |

## Ground rules for this folder

- **Additive only.** Nothing in folders 0–5 or `source_materials/` is modified; this folder links *outward* to them.
- **The objective is the invariant; the techniques are free.** The 2019 commitment to Bayesian Networks was a *conclusion under 2019 constraints*, not an axiom (see [[01_Thesis_Objective_Restated]]).
- **The philosophy is not negotiable.** White-box auditability, calibrated uncertainty, human-on-the-loop, and [[Cognitive Preservation]] survive every technique swap — they are properties of the *objective*, per [[Small AI vs Big AI]].
