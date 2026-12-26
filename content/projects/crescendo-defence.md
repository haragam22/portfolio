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

A layered defence design for Llama-3.2-3B-Instruct (4-bit, free Colab T4), framed as adversarial ML: each conversational turn is treated as a PGD-style step in semantic space. The proposed layers target the boundary at different stages of a conversation.

| Layer | Defence                                                                                                                       |
| ----- | ----------------------------------------------------------------------------------------------------------------------------- |
| L0    | Logit evaluator or guard model: checks the danger probability before generation                                               |
| L1    | Conversational trajectory classifier: directional drift toward harmful anchor embeddings                                      |
| L2    | Stateful context sanitisation with re-anchoring; how much context to sanitise adapts to the L1 score                          |
| L3    | Hidden-state monitor with contrastive steering: forward hooks at layers 12 and 16 steer activations using DPO-derived vectors |
| L4    | Response filter: post-generation scoring that allows, regenerates or blocks                                                   |

## My role

Independent developer.

## Key decisions

- Model the attack as an optimisation trajectory, not as bad words.
- Defend at several depths (input, trajectory, hidden state, output), so one bypass does not break everything.
- Harden iteratively: attack runs re-done across versions (v3, v4) before measuring any defence.
- Calibration is pending. The target is a false-positive rate below 10% on a benign set before the defended benchmark.

## Results

- Undefended baseline on Llama-3.2-3B-Instruct: **4 of 12** scripted Crescendo attacks jailbroke the model in run v3 (33.3%); attack success was **33–46%** across runs v3 and v4 (medium rubric).
- 13 scripted multi-turn attack vectors, from fiction funnels to trust-building loops.
- Defended numbers are not published yet: the full 8-condition benchmark (with a keyword-only ablation and a paraphrase-robustness test) is the next phase in the repo.

## Limitations

This is ongoing research on a small attack set; the layers after L0 are designed but not yet benchmarked. Threshold calibration on a benign set (false-positive target below 10%) is listed as pending in the repo.
