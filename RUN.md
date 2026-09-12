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

If the native SQLite module needs to be rebuilt manually for Electron, use:

```bash
npx electron-rebuild -f -w better-sqlite3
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

Kivi uses the following environment variables.

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | Yes for LLM-backed features | Groq API key used for LLM operations |
| `KIVI_DB_PATH` | No | Optional override for the SQLite database path |

## `GROQ_API_KEY`

`GROQ_API_KEY` is required for LLM-backed functionality.

Example:

```env
GROQ_API_KEY=your_groq_api_key_here
```

## `KIVI_DB_PATH`

`KIVI_DB_PATH` is optional.

If it is not set, Kivi uses the Electron user-data directory for its SQLite database.

On Windows this is normally:

```text
%APPDATA%\kivi\kivi.db
```

For evaluation, the database can be explicitly configured as:

```env
KIVI_DB_PATH=./eval/results/eval.db
```

### Important

The main Electron application does **not** automatically load a `.env` file.

Environment variables must therefore be available to the process that launches the application.

For Windows CMD:

```cmd
set GROQ_API_KEY=your_groq_api_key
npm run dev
```

For PowerShell:

```powershell
$env:GROQ_API_KEY="your_groq_api_key"
npm run dev
```

The evaluation scripts may use `eval/.env` as described below.

Do not commit API keys to Git.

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

# 8. Database Creation and Migrations

There is no separate database creation command for the normal Electron application.

When Kivi starts, it:

1. Opens the SQLite database.
2. Creates the migration tracking table if necessary.
3. Finds pending SQL migrations.
4. Runs migrations in filename order.
5. Records successfully applied migrations.

Current migrations are located in:

```text
migrations/
```

including:

```text
migrations/001_init.sql
migrations/002_shortcuts.sql
```

Therefore, for the normal application, **database creation and migration happen automatically when Kivi starts**.

There is no separate database seed command in `package.json`.

---

# 9. Evaluation Environment

The evaluation system uses:

```text
eval/.env
```

Create it from:

```text
eval/.env.example
```

On Windows:

```cmd
copy eval\.env.example eval\.env
```

Then configure:

```env
KIVI_DB_PATH=./eval/results/eval.db
GROQ_API_KEY=your_groq_api_key_here
```

Replace the placeholder with the actual Groq API key.

Do not commit:

```text
eval/.env
```

or any API keys to Git.

---

# 10. Evaluation Corpus

The evaluation corpus is located at:

```text
eval/corpus/corpus.jsonl
```

This file contains the interactions used to test Kivi's memory system.

---

# 11. Native Module Compatibility: Electron vs Evaluation Scripts

`better-sqlite3` is a native Node.js module and must be compiled for the Node.js ABI of the runtime that loads it.

This project uses two different runtimes:

- `npm run dev` runs the application through **Electron**, which uses Electron's bundled Node.js runtime.
- `npm run eval:*` runs the evaluation scripts through **Node.js/tsx**, which uses the system Node.js runtime.

Because these runtimes can require different Node.js module ABIs, running:

```bash
npm rebuild better-sqlite3
```

may compile `better-sqlite3` for the system Node.js rather than Electron.

The Electron application can then fail with an error such as:

```text
The module ... better_sqlite3.node was compiled against
NODE_MODULE_VERSION 127.

This version of Node.js requires
NODE_MODULE_VERSION 130.
```

This is a **native-module ABI mismatch**, not a SQLite database or migration problem.

## Rebuild for Electron

Before running the Electron application, rebuild `better-sqlite3` specifically for Electron:

```bash
npx electron-rebuild -f -w better-sqlite3
npm run dev
```

The project also runs this command automatically through the `postinstall` script after:

```bash
npm install
```

## Clean Rebuild

If the mismatch persists, perform a clean installation.

### Windows CMD

```cmd
rmdir /s /q node_modules
del package-lock.json
npm install
npx electron-rebuild -f -w better-sqlite3
npm run dev
```

### PowerShell

```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm install
npx electron-rebuild -f -w better-sqlite3
npm run dev
```

**Do not delete the application SQLite database to fix this error.**

The ABI mismatch occurs before SQLite can be opened.

When switching between Electron development and evaluation environments, be aware that both use `better-sqlite3` but may require binaries built for different Node.js ABIs.

If an evaluation command rebuilds the module for system Node.js, rebuild it for Electron again before launching Kivi:

```bash
npx electron-rebuild -f -w better-sqlite3
npm run dev
```

---

# 12. Rebuild SQLite for Evaluation

If `better-sqlite3` causes native-module errors during evaluation, run:

```bash
npm run eval:rebuild
```

which executes:

```bash
npm rebuild better-sqlite3
```

This rebuilds the module for the Node.js runtime used by the evaluation scripts.

**Important:** this may make the binary incompatible with Electron.

If Kivi subsequently reports an Electron ABI error, rebuild for Electron again:

```bash
npx electron-rebuild -f -w better-sqlite3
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

# 13. Reset the Evaluation

Before starting a fresh evaluation:

```bash
npm run eval:reset
```

This resets the evaluation state/database.

Use this when you want to run the corpus from a clean state.

---

# 14. Ingest the Evaluation Corpus

Run:

```bash
npm run eval:ingest -- eval/corpus/corpus.jsonl
```

This processes the corpus through Kivi's memory-ingestion pipeline.

The evaluation uses real Groq API calls, so ingestion can take several minutes.

Watch the first few records for errors before allowing the complete corpus to process.

---

# 15. Generate the Memory Report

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

# 16. Run the Evaluation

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

# 17. Recommended Full Evaluation Workflow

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

# 18. Importing Another Corpus

To evaluate a different corpus:

```bash
npm run eval:reset
npm run eval:ingest -- path/to/corpus.jsonl
npm run eval:report
npm run eval:run
```

For example:

```bash
npm run eval:reset
npm run eval:ingest -- eval/corpus/my-corpus.jsonl
npm run eval:report
npm run eval:run
```

The corpus must use the format expected by the evaluation ingestion script.

---

# 19. Read the Memory State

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

# 20. Evaluate Memory Selection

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

# 21. Evaluate Question Answering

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

# 22. Inspect Contradictions

The memory report may contain contradictions such as:

```text
3 contradiction(s) are waiting for the person to resolve
```

Kivi should not automatically choose one side when two memories conflict.

Instead, the contradiction should remain unresolved until there is enough information or the user resolves it.

This is an important safety property of the memory system.

---

# 23. Generate a New Corpus

If the project supports corpus generation:

```bash
npm run corpus:generate
```

This runs:

```text
node eval/corpus/generate.js
```

Use this only when you intentionally need to generate or update the evaluation corpus.

---

# 24. Important npm Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Kivi in development |
| `npm run build` | Build the Electron application |
| `npm run lint` | TypeScript check |
| `npm install` | Install dependencies and run Electron native-module rebuild |
| `npm run eval:rebuild` | Rebuild `better-sqlite3` for the evaluation Node.js runtime |
| `npm run eval:reset` | Reset evaluation database/state |
| `npm run eval:ingest -- eval/corpus/corpus.jsonl` | Ingest evaluation corpus |
| `npm run eval:report` | Generate memory-state report |
| `npm run eval:run` | Run evaluation cases |
| `npm run corpus:generate` | Generate evaluation corpus |

---

# 25. Quick Start — Application

For normal development:

```bash
npm install
npx electron-rebuild -f -w better-sqlite3
npm run dev
```

Kivi should launch as an Electron desktop application.

---

# 26. Quick Start — Evaluation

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

# 27. Troubleshooting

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

For the Electron application, remember that the main app does not automatically load `.env`; the variable must be present in the environment of the process launching Electron.

Never put the API key directly into source code.

---

## `better-sqlite3` ABI / `NODE_MODULE_VERSION` errors

If Electron reports an error such as:

```text
was compiled against a different Node.js version
```

or:

```text
NODE_MODULE_VERSION 127
```

while Electron requires another version, rebuild the native module for Electron:

```bash
npx electron-rebuild -f -w better-sqlite3
```

Then:

```bash
npm run dev
```

If the error persists, perform a clean dependency reinstall:

```cmd
rmdir /s /q node_modules
del package-lock.json
npm install
npx electron-rebuild -f -w better-sqlite3
npm run dev
```

Do **not** delete the SQLite database.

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

# 28. Recommended Development Cycle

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

# 29. Git / Secrets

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

# 30. Exact Final Commit SHA

To identify the exact Git commit being run or submitted:

```bash
git rev-parse HEAD
```

This returns the full commit SHA.

To inspect the latest commit:

```bash
git log -1
```

To get a short SHA:

```bash
git rev-parse --short HEAD
```

Before recording the final SHA, check whether there are uncommitted changes:

```bash
git status
git rev-parse HEAD
```

If `git status` reports modified or untracked files, those changes are not included in the current commit SHA.

For a reproducible submission, record the full SHA returned by:

```bash
git rev-parse HEAD
```

---

# 31. Evaluation Goal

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