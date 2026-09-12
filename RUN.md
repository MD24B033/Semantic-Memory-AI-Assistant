# Kivi — Run & Evaluation Guide

Kivi is an Electron desktop application built with React, Vite, TypeScript, and SQLite (`better-sqlite3`).

This document explains how to install, run, build, and evaluate Kivi.

---

# 1. Requirements

Install:

- Node.js
- npm
- Git

Check your versions:

```bash
node --version
npm --version
```

---

# 2. Install Dependencies

From the project root:

```bash
npm install
```

The project's `postinstall` script automatically rebuilds `better-sqlite3` for Electron:

```bash
electron-rebuild -f -w better-sqlite3
```

If the native SQLite module needs to be rebuilt manually:

```bash
npm rebuild better-sqlite3
```

---

# 3. Run Kivi

Start the development environment:

```bash
npm run dev
```

This starts the Vite development server and the Electron development environment through the project's Electron/Vite configuration.

The Kivi desktop application should open automatically.

If Electron does not open, check the terminal for errors.

---

# 4. Build Kivi

To create a production build:

```bash
npm run build
```

This runs:

```text
TypeScript build
        ↓
Vite build
```

The Electron entry point is configured as:

```text
dist-electron/main/index.js
```

from the `main` field in `package.json`.

---

# 5. Type Check / Lint

Run the TypeScript check:

```bash
npm run lint
```

This runs:

```bash
tsc -b --noEmit
```

This does not modify the compiled output.

---

# 6. Environment Variables

Kivi's evaluation system uses a separate environment file.

Create:

```text
eval/.env
```

from:

```text
eval/.env.example
```

On Windows:

```bash
copy eval\.env.example eval\.env
```

Then configure:

```env
KIVI_DB_PATH=./eval/results/eval.db
GROQ_API_KEY=your_groq_api_key_here
```

Replace the placeholder with the actual Groq API key.

Do not commit `eval/.env` or API keys to Git.

---

# 7. Evaluation Database

The evaluation system uses its own SQLite database:

```text
eval/results/eval.db
```

This is separate from Kivi's normal application database.

This separation is intentional.

The evaluation harness should never accidentally modify the real Kivi database.

---

# 8. Evaluation Corpus

The evaluation corpus is located at:

```text
eval/corpus/corpus.jsonl
```

This file contains the interactions used to test Kivi's memory system.

---

# 9. Rebuild SQLite for Evaluation

If `better-sqlite3` causes native-module errors during evaluation, run:

```bash
npm run eval:rebuild
```

which executes:

```bash
npm rebuild better-sqlite3
```

A successful rebuild should report:

```text
rebuilt dependencies successfully
```

If rebuilding fails and the project is inside OneDrive, pause OneDrive synchronization and retry.

OneDrive can lock files while syncing, which can interfere with:

- `node_modules`
- native Node modules
- SQLite databases

For persistent issues, move the project outside OneDrive.

For example:

```text
C:\dev\kivi
```

instead of:

```text
C:\Users\<username>\OneDrive\Desktop\kivi
```

---

# 10. Reset the Evaluation

Before starting a fresh evaluation:

```bash
npm run eval:reset
```

This resets the evaluation state/database.

Use this when you want to run the corpus from a clean state.

---

# 11. Ingest the Evaluation Corpus

Run:

```bash
npm run eval:ingest -- eval/corpus/corpus.jsonl
```

This processes the corpus through Kivi's memory-ingestion pipeline.

The evaluation uses real Groq API calls, so ingestion can take several minutes.

Watch the first few records for errors before allowing the complete corpus to process.

---

# 12. Generate the Memory Report

Generate the memory-state report:

```bash
npm run eval:report
```

This executes:

```text
tsx eval/src/report.ts
```

The report summarizes the memories produced by the ingestion process.

---

# 13. Run the Evaluation

After ingestion and report generation:

```bash
npm run eval:run
```

This runs the evaluation questions against Kivi's generated memory state.

Results are written to:

```text
eval/results/
```

---

# 14. Recommended Full Evaluation Workflow

Whenever evaluating a new version of Kivi's memory system, use:

```bash
npm run eval:reset
```

Then:

```bash
npm run eval:ingest -- eval/corpus/corpus.jsonl
```

Then:

```bash
npm run eval:report
```

Then:

```bash
npm run eval:run
```

In complete form:

```bash
npm run eval:reset
npm run eval:ingest -- eval/corpus/corpus.jsonl
npm run eval:report
npm run eval:run
```

---

# 15. Read the Memory State

After ingestion/report generation, inspect:

```text
eval/results/latest-memory-state.summary.md
```

This contains:

- Number of interactions ingested
- Number of memories created
- Facts
- Preferences
- Skills
- Episodes
- Superseded memories
- Contradictions
- Ignored interactions
- Model calls
- Token usage
- Database size
- Estimated cost, when available

---

# 16. Evaluate Memory Selection

The goal is not to turn every interaction into a memory.

Kivi should selectively remember useful information and ignore ordinary conversation.

For example:

```text
501 interactions
↓
38 memories
↓
462 records produced no memory
```

This means most interactions were intentionally ignored.

That is generally a good result for a selective memory system.

However, the actual memories should also be inspected for quality.

Look for:

- Duplicate memories
- Low-value temporary memories
- Incorrect facts
- Missing important information
- Incorrect scopes
- Contradictions
- Memories that should have been consolidated

---

# 17. Evaluate Question Answering

After:

```bash
npm run eval:run
```

inspect the generated:

```text
eval/results/run-*.summary.md
```

These contain the evaluation results for the question cases.

Pay particular attention to questions where the required information is intentionally absent from the user's history.

Kivi should not invent an answer.

Expected behavior:

```text
Question
   ↓
Search available memory/history
   ↓
No reliable information
   ↓
Abstain
   ↓
Do not hallucinate
```

A memory system should be evaluated on both:

1. **What it chooses to remember**
2. **How accurately it uses those memories**

---

# 18. Inspect Contradictions

The memory report may contain contradictions such as:

```text
3 contradiction(s) are waiting for the person to resolve
```

Kivi should not automatically choose one side when two memories conflict.

Instead, the contradiction should remain unresolved until there is enough information or the user resolves it.

This is an important safety property of the memory system.

---

# 19. Generate a New Corpus

If the project supports corpus generation:

```bash
npm run corpus:generate
```

This runs:

```text
node eval/corpus/generate.js
```

Use this only when you intentionally need to generate/update the evaluation corpus.

---

# 20. Important npm Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Kivi in development |
| `npm run build` | Build the Electron application |
| `npm run lint` | TypeScript check |
| `npm install` | Install dependencies and rebuild Electron native modules |
| `npm run eval:rebuild` | Rebuild `better-sqlite3` |
| `npm run eval:reset` | Reset evaluation database/state |
| `npm run eval:ingest -- eval/corpus/corpus.jsonl` | Ingest evaluation corpus |
| `npm run eval:report` | Generate memory-state report |
| `npm run eval:run` | Run evaluation cases |
| `npm run corpus:generate` | Generate evaluation corpus |

---

# 21. Quick Start — Application

For normal development:

```bash
npm install
npm run dev
```

Kivi should launch as an Electron desktop application.

---

# 22. Quick Start — Evaluation

First configure:

```text
eval/.env
```

with:

```env
KIVI_DB_PATH=./eval/results/eval.db
GROQ_API_KEY=your_groq_api_key_here
```

Then:

```bash
npm run eval:reset
npm run eval:ingest -- eval/corpus/corpus.jsonl
npm run eval:report
npm run eval:run
```

Then inspect:

```text
eval/results/latest-memory-state.summary.md
```

and:

```text
eval/results/run-*.summary.md
```

---

# 23. Troubleshooting

## `KIVI_DB_PATH is not set`

Check:

```text
eval/.env
```

It must contain:

```env
KIVI_DB_PATH=./eval/results/eval.db
```

Also make sure the file is not empty.

---

## `GROQ_API_KEY` errors

Check:

```text
eval/.env
```

Make sure:

```env
GROQ_API_KEY=...
```

contains a valid API key.

Never put the API key directly into source code.

---

## `npm error Missing script: "eval:report"`

Check:

```bash
npm run
```

The following script should be listed:

```text
eval:report
```

The corresponding file should exist:

```text
eval/src/report.ts
```

The package script is:

```json
"eval:report": "tsx eval/src/report.ts"
```

---

## `better-sqlite3` errors

First try:

```bash
npm run eval:rebuild
```

If that fails:

```bash
npm rebuild better-sqlite3
```

If the project is inside OneDrive, pause synchronization and retry.

If the problem continues, move the project outside OneDrive.

---

## Electron does not start

Run:

```bash
npm run dev
```

and inspect the terminal output.

Also check that the Electron/Vite configuration and Electron entry files exist.

The configured production Electron entry point is:

```text
dist-electron/main/index.js
```

---

# 24. Recommended Development Cycle

When changing Kivi's memory system:

```text
Modify memory system
        ↓
Run application
        ↓
Test manually
        ↓
Reset evaluation
        ↓
Ingest corpus
        ↓
Generate report
        ↓
Run evaluation
        ↓
Inspect memory state
        ↓
Inspect evaluation cases
        ↓
Modify system again
```

Commands:

```bash
npm run dev
```

Then, when evaluating:

```bash
npm run eval:reset
npm run eval:ingest -- eval/corpus/corpus.jsonl
npm run eval:report
npm run eval:run
```

---

# 25. Git / Secrets

Do not commit:

```text
.env
.env.local
eval/.env
```

Do not commit API keys.

The evaluation SQLite database should also normally remain local:

```text
eval/results/eval.db
```

Use `.gitignore` to prevent accidental commits of secrets and local evaluation data.

---

# 26. Evaluation Goal

Kivi's memory system should:

1. Select meaningful information.
2. Ignore irrelevant interactions.
3. Avoid creating excessive memories.
4. Consolidate duplicate information.
5. Detect contradictions.
6. Avoid silently resolving conflicting information.
7. Retrieve useful memories when answering questions.
8. Abstain when information is absent.
9. Avoid hallucinating personal context.
10. Maintain useful long-term context without storing everything.

The objective is therefore **not maximum memory creation**.

The objective is:

```text
High-quality memory
        +
Accurate retrieval
        +
Correct abstention
        +
Low unnecessary storage
```