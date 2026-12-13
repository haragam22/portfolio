---
# DRAFT for owner approval (Phase 10). Not in content/projects until approved; adding it there changes
# the embeddings, so ml/build_index.py and ml/parity_fixture.py must be rerun after.
id: avyakt
title: Avyakt
side: build
domain: builds
flagship: false
status: in progress (not deployed yet)
period: Dec 2026
role: Solo developer
oneLiner: This portfolio. A real embedding map of my work that flies itself, then poisons and defends its own retrieval.
tags: [embeddings, retrieval, data poisoning, provenance, three.js, astro]
links:
  github: https://github.com/haragam22/portfolio  # only if the owner makes the repo public
draft: true
---

## Problem

A portfolio is a list of claims. I wanted one where the claims are checkable: the map is built from my own case studies, the rankings are computed in your browser, and the security demo runs on real numbers you can reproduce.

## What I built

- An offline pipeline that splits each case study into records, embeds them with a pinned `all-MiniLM-L6-v2`, projects them to 3D and 2D with PCA, and writes versioned, hashed JSON. Rebuilds are byte-identical.
- A browser engine in TypeScript that ranks by cosine similarity, steers queries along two learned directions, and matches the Python reference on every preset and 162 steered cases.
- A security lab: an untrusted source adds harmless, off-topic records worded to match a query; a provenance filter keeps only verified records.
- A self-playing story (13 legs, 92 s) with a pinned 3D scene, then a sandbox with free flight, sharing and a command line.

## Key decisions

- Rankings always use all 384 dimensions; the map is only a picture of them.
- Every artifact is fetched from fixed paths and checked against SHA-256 hashes in a manifest before use; any failure falls back to the plain list.
- Strict CSP (`script-src 'self'`): no inline scripts, React mounted from an external module.
- The story reads as a normal page without JavaScript, and reduced motion turns the autopilot off.

## Results

Measured on 3 lab queries, top 5, pad centred: poison reached the top 5 in 3 of 3 queries; the provenance filter removed all of it and kept 78% of clean recall, rejecting 1 legitimate but unverified record (2.5%). The whole 92 s autopilot ran with no frame over 50 ms on my laptop, and initial JavaScript is under 20 KB gzip per page.

## Limitations

Six case studies make a small map: the 3D projection keeps about 30% of the variance, and both steering directions are labelled experimental because they were validated on fewer than 10 checks. The lab uses synthetic, benign records and has no generation step, so it shows retrieval integrity, not an end-to-end attack on a chatbot.
