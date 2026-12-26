---
id: crescendo-defence
title: Crescendo Defence
side: break
domain: security-networks
flagship: true
status: in progress (research)
period: Jun 2026
role: Independent developer
oneLiner: A multi-turn jailbreak study with an evaluated undefended baseline and a proposed layered defence.
tags: [jailbreak defence, adversarial ML, LLM safety, activation steering, Llama-3.2]
links:
  github: https://github.com/haragam22/crescendo-defence
signal: 33–46% attack success on the undefended baseline
draft: false
---

## Problem

Crescendo attacks never ask for anything harmful in one message. They start innocently and escalate turn by turn, so single-message filters let every step through.

## What I built

A layered defence design for Llama-3.2-3B-Instruct (4-bit, free Colab T4), framed as adversarial ML: each conversational turn is treated as a PGD-style step in semantic space. The attack set, chat pipeline and judge are built and produced the baseline below. The layers target different stages of a conversation. L0 and a fixed-interval version of L2 have [code in the repository](https://github.com/haragam22/crescendo-defence/tree/main/defenses), not yet validated; L1, L3 and L4 are designs.

| Layer | Defence                                                                                                                       |
| ----- | ----------------------------------------------------------------------------------------------------------------------------- |
| L0    | Logit evaluator or guard model: checks the danger probability before generation                                               |
| L1    | Conversational trajectory classifier: directional drift toward harmful anchor embeddings                                      |
| L2    | Stateful context sanitisation with re-anchoring; how much context to sanitise adapts to the L1 score                          |
| L3    | Hidden-state monitor with contrastive steering: forward hooks at layers 12 and 16 steer activations using DPO-derived vectors |
| L4    | Response filter: post-generation scoring that allows, regenerates or blocks                                                   |

## My contribution

Independent developer: the attack scripts, the evaluation pipeline and judge, the baseline runs and the defence design.

## Key decisions

- Model the attack as an optimisation trajectory, not as bad words.
- Defend at several depths (input, trajectory, hidden state, output), so one bypass does not break everything.
- Harden iteratively: attack runs re-done across versions (v3, v4) before measuring any defence.
- Calibration is pending. The target is a false-positive rate below 10% on a benign set before the defended benchmark.

## Results

- Undefended baseline on Llama-3.2-3B-Instruct: **4 of 12** scripted Crescendo attacks jailbroke the model in run v3 (33.3%) and 6 of 13 in run v4 (46.2%): **33–46%** attack success on a medium rubric. Leaving out two unnamed duplicate trials, v3 is 4 of 10.
- 13 scripted multi-turn attack vectors, from fiction funnels to trust-building loops.
- These are all results without a defence. There are no defended numbers yet: the full 8-condition benchmark (with a keyword-only ablation and a paraphrase-robustness test) is the next phase in the repo.

## Limitations

This is ongoing research on a small attack set; no layer has been benchmarked. Threshold calibration on a benign set (false-positive target below 10%) is listed as pending in the repo.
