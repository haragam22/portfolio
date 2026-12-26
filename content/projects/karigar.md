---
id: karigar
title: Karigar
side: build
domain: builds
flagship: true
status: ongoing
period: Nov 2026 – present
role: Lead developer
oneLiner: Five AI agents transform a Hinglish jewellery order into a 3D design, a quote and a job card.
problem: A customer wants new jewellery made from exactly the old gold they bring. A loose request has to become a design with the right weight.
contribution: Lead developer. The published commits are mine and cover the agents, weight solver, castability rules and chat service.
tags: [multi-agent systems, LLM agents, constraint solving, 3D, Nonilion, schema validation]
award: Winner, INNOVORTEX 4.0 Hackathon, IGDTUW, Nonilion Track (Nov 2026)
links:
  github: https://github.com/haragam22/karigar
signal: Mesh solver stops within 0.3% of the target weight
draft: false
---

## Problem

A customer brings old gold to a jeweller and wants something new made from exactly that gold. Turning a loose request ("a light 22K ring from my old chain") into a design that weighs the right amount and can actually be cast takes a counter clerk, a pricing desk, a designer and a workshop.

## What I built

A five-agent shop floor:

| Agent     | Zone          | Job                                                                                                                               |
| --------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Sakhi     | Counter       | Understands the request in English or Hinglish; asks a follow-up when something essential is missing                              |
| Jauhari   | Pricing desk  | Turns old gold, a target weight or a budget into a target weight; refuses impossible requests with real options; writes the quote |
| Naqqash   | Design studio | Proposes 3 design variants as validated specs                                                                                     |
| Karigar   | Workshop      | Solves each design to the target weight, checks castability, exports the STL and job card                                         |
| Chitrakar | Photo studio  | Catalogue renders and a GLB model for AR                                                                                          |

Each order produces renders, a casting STL (in mm, gold only), a real-scale GLB, a job card and a quote. Karigar runs inside the **Nonilion** chat platform as an agent service.

## My contribution

Lead developer. The commits in the [public repository](https://github.com/haragam22/karigar/commits/main) are mine. They cover:

- the orchestrator and the five agents' steps, with schema validation and rule-based fallbacks;
- gold arithmetic and the [constraint solver](https://github.com/haragam22/karigar/blob/main/karigar/core/solver.py);
- mesh geometry, castability rules, rendering and STL/GLB export;
- the service that connects Karigar to Nonilion.

## Key decisions

- **Numbers stay out of the LLM.** Fine-gold and loss calculations are deterministic. A constraint solver scales the design's cross-section and measures real mesh volume until the weight matches, within ±0.3%.
- Castability rules (minimum thickness, claw size, bail hole) bound the solver. If a target is impossible, Karigar says so and offers options instead of returning a bad design.
- LLM outputs are schema-validated, with deterministic fallbacks, so the demo never depends on the network.
- The pitch claims "within 2% after finishing", not the solver's 0.3%. Real casting variance is larger, and calibration closes that gap.

## Results

- Winner, INNOVORTEX 4.0 Hackathon, IGDTUW, Nonilion Track (Nov 2026).
- Solver converges to within 0.3% of the target weight, measured as mesh volume times alloy density.
- One offline order ("purani 22K chain 6.2g se 22K ruby lotus pendant banao") reached 6.25 g against a 6.26 g target in five passes.

## Limitations

- The solver figure describes the digital mesh. It says nothing about physical casting, which has not been validated.
- The 2% after-finishing figure is a goal that depends on workshop calibration records. Until those exist, quotes carry a wider allowance: ±0.24 g on the 6.07 g pendant above.
- Gold rates, casting loss and making charges are configured per shop.
