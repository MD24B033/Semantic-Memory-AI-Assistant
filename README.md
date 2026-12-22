# Semantic Memory AI Assistant

An Electron writing assistant that turns rough transcripts into drafts for email, chat, and code. Paste or type a transcript, choose a simulated app, and review the formatted result. The prototype uses text input and simulated destinations. It does not record audio or send messages.

## Try it

1. Select mail and enter “I prefer short emails with no greeting. Tell Maya the demo moved to Friday.”
2. Review the draft and check Memory for any saved preferences. You can also add a preference manually.
3. Open Ask Memory and ask “When did I say the demo was happening?” Try a question about a detail you never supplied to test abstention.

## Setup

Use Node.js 22.12+ and npm. From the project root in PowerShell, run

```powershell
npm ci
Copy-Item .env.example .env
```

Set GROQ_API_KEY in .env, then run `npm run dev`. Use `npm run build` to type-check and bundle the app.

## Design and data

- React and TypeScript render the workspace. Electron exposes operations through a preload bridge.
- SQLite stores transcripts, memories, styles, and shortcuts on disk. Set SEMANTIC_MEMORY_DB_PATH to override the default location.
- Formatting, memory extraction, and question answering send relevant text to Groq. Use synthetic examples for demos. Filtering extracted memories does not redact the original transcript.
- Possible conflicts are queued for review. Word overlap can flag unrelated statements or miss paraphrases.

## Evaluation

The evaluation scripts call the same processing modules as the desktop app. The synthetic dataset contains 500 transcript records and 16 questions. Use a separate database and a Groq key in eval/.env. Ingestion and question answering make live calls and may incur charges.

```powershell
Copy-Item eval/.env.example eval/.env
# Add your key to eval/.env before continuing.
npm run eval:rebuild
npm run eval:ingest -- eval/corpus/corpus.jsonl
npm run eval:report
npm run eval:run
```

Inspect eval/results for memory summaries and answers. Run `npm run postinstall` to rebuild better-sqlite3 for Electron before returning to desktop development.
