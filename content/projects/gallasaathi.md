---
id: gallasaathi
title: GallaSaathi
side: build
domain: builds
flagship: true
status: prototype
period: 2026 (Gemma 4 Hackathon)
role: Solo developer
oneLiner: A voice-first AI copilot that lets kirana shopkeepers run credit, ledger and stock by speaking.
tags: [voice AI, Gemma 4, LoRA fine-tuning, function calling, speech recognition, financial inclusion]
links:
  github: https://github.com/haragam22/galla-sathi
  demo: https://galla-sathi.vercel.app
draft: false
---

## Problem

Many kirana shopkeepers track udhaar (credit), sales and stock in notebooks. Typing into an app is slow, and most apps don't understand Hindi, Punjabi or mixed-language speech.

## What I built

A voice-first copilot, built for the Gemma 4 Hackathon (Kaggle, Track 1 "Vaani"):

- Speak naturally in Hindi, Punjabi or code-switched English. Speech is transcribed with Sarvam / AI4Bharat ASR.
- A fine-tuned Gemma 4 model (LoRA) extracts several intents from one sentence and turns them into structured JSON function calls.
- An **append-only** ledger and inventory: mistakes are fixed with new entries, never edits, so the audit trail survives.
- A **trust layer**: if a name is ambiguous ("Rahul": Sharma or Verma?) or confidence is low, it stops and asks before writing anything.
- Conversational BI ("how much Maggi do I have?") answered from the database.
- Collection reminders whose tone escalates with days overdue.

Stack: FastAPI, Supabase (Postgres), Sarvam ASR, Gemma 4 E4B + custom LoRA adapter.

## My contribution

Solo: I designed and built the whole project.

## Key decisions

- Never let the model write money data unconfirmed: confirmation gates on ambiguity and low confidence.
- Append-only data model for trust and auditability.
- Fine-tune for multi-intent extraction rather than prompt a general model.

## Results

Built and deployed for the hackathon. It did not place; no result is claimed.
