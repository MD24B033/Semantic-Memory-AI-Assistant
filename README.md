# Kivi

**Kivi** is a dictation-first interface designed for **cognitive offloading**.

Instead of treating speech-to-text as simple transcription, Kivi uses semantic memory and contextual processing to turn natural, imperfect dictation into **task-specific, usable transcripts**.

The core idea is simple:

> Users should be able to express what they mean naturally without repeatedly providing the same context.

Kivi is designed to sit between the user and the application or AI system they are communicating with. It improves the representation of intent without becoming the application itself.

---

## Product

Normal speech-to-text systems primarily optimize for literal transcription. This works well when users speak in complete, structured sentences, but becomes less effective when speech contains:

- incomplete thoughts
- shorthand
- references to previous interactions
- implicit preferences
- application-specific terminology
- repeated context
- conversational phrasing

Kivi addresses this by combining the current dictation with **semantic memory and task context**.

```text
Natural Dictation
       ↓
Transcript Processing
       ↓
Context Retrieval
       ↓
Semantic Memory
       ↓
Transcript Calibration
       ↓
Task / Application-specific Output
```

The goal is not to generate more text. The goal is to generate a transcript that better represents **what the user intended to communicate**.

Kivi therefore focuses on communication and intent rather than autonomous task execution.

---

# Architecture

Kivi is implemented as a desktop Electron application.

```text
┌──────────────────────────┐
│          User            │
│   Speech / Dictation     │
└────────────┬─────────────┘
             │
             ↓
┌──────────────────────────┐
│     Input Processing     │
│ Transcript normalization │
└────────────┬─────────────┘
             │
             ↓
┌──────────────────────────┐
│    Context Retrieval     │
│ Current + relevant past  │
└────────────┬─────────────┘
             │
             ↓
┌──────────────────────────┐
│     Semantic Memory      │
│ Facts / Episodes / etc.  │
└────────────┬─────────────┘
             │
             ↓
┌──────────────────────────┐
│  Transcript Calibration  │
│ Context-aware rewriting  │
└────────────┬─────────────┘
             │
             ↓
┌──────────────────────────┐
│     Target Application   │
│ Messages / Mail / Agents │
└──────────────────────────┘
```

## Core Components

### Electron

Kivi runs as a desktop application using Electron. This provides the desktop runtime and allows the interface to operate as an application rather than a browser-only tool.

### React + Vite

The frontend is implemented using React and Vite.

React handles the user interface while Vite provides the development and build environment.

### TypeScript

The application and evaluation infrastructure use TypeScript/TSX for typed application logic.

### SQLite

Kivi uses SQLite for local persistence.

The database is accessed through `better-sqlite3`, providing a synchronous native SQLite interface suitable for the desktop environment.

### AI Layer

The AI layer is used for semantic processing rather than autonomous execution.

Depending on the operation, AI is used to:

- identify potentially useful memories
- classify memory information
- interpret contextual relationships
- retrieve or apply relevant context
- calibrate transcripts
- identify ambiguity
- avoid inventing missing context

---

# Semantic Memory

Semantic memory is the main architectural component that differentiates Kivi from conventional dictation.

Kivi does not attempt to permanently remember every interaction.

Instead, interactions are evaluated for whether they contain information that can be useful later.

The memory model is divided into different categories.

### Timeline

Stores time-bound events and experiences.

Examples include:

- something that happened during a previous task
- an action performed at a particular time
- a temporary state that may be relevant later

Timeline information can also expose contradictions between previous and current information.

### Application / Software Context

Stores durable information about software, applications, and workflows that is necessary for interpreting future dictation.

This is intentionally different from storing the complete state of an application.

Kivi should store only the information required to interface with that application correctly.

### Personalization

Stores relatively stable information that can generally apply across interactions.

Examples include:

- preferences
- interests
- goals
- skills
- recurring user characteristics relevant to interaction

Temporary instructions should not automatically become permanent personalization.

### People, Projects and Entities

Stores durable information required to correctly identify recurring entities.

For example, if a person, project, or software system repeatedly appears in conversations, Kivi can retain the minimum information necessary to distinguish and understand that entity.

### Task-Specific Patterns

Stores stable patterns associated with particular tasks or workflows.

These patterns are intentionally scoped to the relevant task rather than generalized across unrelated situations.

---

# Memory Boundaries

A central design principle of Kivi is that **remembering more is not necessarily better**.

The system should distinguish between:

```text
Temporary Instruction
        ≠
Durable Preference

Application Context
        ≠
User Knowledge

Uncertain Inference
        ≠
Fact
```

Kivi should not silently convert temporary instructions into long-term preferences.

Similarly, application-specific information should not automatically become general knowledge about the user.

When information is uncertain or contradictory, Kivi should surface that uncertainty instead of silently selecting an interpretation.

This is important because incorrect personalization can be worse than having no personalization.

---

# Use Cases

## 1. Messages and Chat

A user can dictate a message conversationally without manually constructing a perfectly formatted sentence.

For example, the user can provide fragmented or shorthand speech while Kivi uses relevant context to produce a more appropriate transcript.

---

## 2. Email

Kivi can use known formatting or communication preferences when preparing dictated email content.

Instead of repeatedly specifying the same preferences, the system can apply durable contextual information when it is relevant.

---

## 3. Working With AI Agents

Kivi can act as an interface between natural speech and coding or AI assistants.

The user can communicate naturally while Kivi transforms the input into a clearer, contextually appropriate prompt.

Kivi does **not** become the coding agent itself.

```text
User
 ↓
Kivi
 ↓
Calibrated Prompt
 ↓
Coding / AI Agent
```

This separation keeps Kivi focused on communication and intent.

---

## 4. Fragmented Dictation

Users frequently speak in incomplete thoughts rather than polished sentences.

Kivi is designed to preserve the user's intent while using available context to make the resulting transcript more useful.

---

## 5. Repeated Context

A major use case is eliminating repetitive context.

Instead of repeatedly explaining:

- who someone is
- how something should be formatted
- what a recurring project refers to
- how a particular workflow works

Kivi can retain the durable information necessary to interpret future requests.

The objective is **context reduction**, not maximum memory storage.

---

# AI Usage

AI is a core component of Kivi, but its role is deliberately constrained.

AI is used primarily for **understanding and transformation**.

### Memory Extraction

The system evaluates interactions and determines whether information is worth retaining.

Most interactions should not create memories.

### Memory Classification

Potential memories can be categorized into different semantic types such as:

- facts
- preferences
- skills
- episodes
- application context
- entities
- task-specific patterns

### Context Retrieval

Relevant historical information can be retrieved when processing a new request.

The objective is to provide enough context to interpret the current task without unnecessarily exposing unrelated historical information.

### Transcript Calibration

Retrieved context can be used to transform a natural or imperfect transcript into a more task-appropriate representation.

### Uncertainty Handling

AI should not invent missing information.

When available context is insufficient or contradictory, the system should be able to ask for clarification rather than making an unsupported assumption.

---

# Evaluation

Kivi includes a dedicated evaluation workflow for testing semantic memory behavior.

The evaluation uses a separate SQLite database and a corpus of interactions.

The current evaluation produced:

| Metric | Result |
|---|---:|
| Interactions ingested | **501** |
| Memories created | **38** |
| Interactions producing no memory | **462** |
| Contradictions waiting for resolution | **3** |
| AI model calls | **49** |
| Database size | **300 KB** |
| Input tokens | **15,019** |
| Output tokens | **15,021** |

The evaluation is primarily testing whether Kivi can **selectively remember** useful information rather than simply storing everything.

### Selective Memory

462 of 501 interactions produced no memory.

That is approximately **92.2%** of the evaluated interactions.

This is an important property of the current system: the majority of conversation should not become persistent memory.

```text
501 interactions
       │
       ├── 462 ignored
       │
       └── 38 memories
```

The result indicates that the current memory extraction pipeline is selective rather than indiscriminately learning from every interaction.

---

# Current Evaluation Findings

The evaluation also exposed several areas that still require improvement.

### Duplicate Memories

Some concepts were stored multiple times with slightly different wording.

For example, the evaluation contained multiple memories around the same null-check request and repeated information about flaky tests.

This suggests that memory consolidation and deduplication can be improved.

### Overly Granular Episodes

Some short-lived events were stored as episodes, including things such as:

- asking for five minutes
- being on the way
- taking a quick break
- being late

These may be valid episodic memories, but the system needs to determine when such information has enough future value to justify persistence.

### Incorrect Categorization

Some information appeared across multiple memory categories.

For example, information about the Messages application appeared as facts, episodes, and preferences.

This indicates that the boundaries between memory categories still need refinement.

### Contradiction Handling

Three contradictions were identified during evaluation.

Importantly, Kivi did not automatically resolve them.

Instead, the contradictions were surfaced for user resolution.

This follows the intended design principle of avoiding silent decisions when the system cannot confidently determine which information is correct.

---

# Limitations

Kivi is an experimental system and has several current limitations.

### Memory Quality

AI-generated memories can be duplicated, overly broad, overly specific, or incorrectly categorized.

Memory extraction therefore requires further evaluation and consolidation logic.

### Context Retrieval

Retrieving relevant context is inherently difficult.

Too little context can result in an incorrect transcript, while too much context can introduce irrelevant information.

### AI Errors

The AI layer can misunderstand dictation, incorrectly infer intent, or select inappropriate contextual information.

Kivi therefore cannot guarantee perfect transcript calibration.

### Ambiguity

When multiple interpretations are possible, Kivi may need additional user input.

The intended behavior is to ask rather than fabricate context.

### Limited Task Context

Kivi intentionally does not attempt to maintain complete application state.

This is a design boundary rather than simply a missing feature.

Kivi stores the information needed to interpret and interface with a task, while the target application remains responsible for the actual task.

### Finite Evaluation

The current results come from a finite evaluation corpus.

The numbers demonstrate the behavior of the current implementation but should not be interpreted as a general measure of real-world performance.

---

# What Kivi Is Not

Kivi is intentionally not:

- a task execution agent
- a coding copilot
- a multi-agent system
- a complete application-state manager
- a generic long-term user profiler

Its responsibility is narrower:

```text
Understand Intent
       ↓
Use Relevant Context
       ↓
Produce Better Communication
```

The target application remains responsible for executing the user's request.

---

# Technology Stack

| Component | Technology |
|---|---|
| Desktop Runtime | Electron |
| UI | React |
| Build Tool | Vite |
| Language | TypeScript |
| Database | SQLite |
| SQLite Driver | better-sqlite3 |
| AI | Groq API |
| Evaluation Runtime | Node.js / TSX |

---

# Evaluation Commands

Install dependencies:

```bash
npm install
```

Run the application:

```bash
npm run dev
```

Build the application:

```bash
npm run build
```

Run TypeScript checks:

```bash
npm run lint
```

The evaluation environment requires an `eval/.env` file:

```env
KIVI_DB_PATH=./eval/results/eval.db
GROQ_API_KEY=your_key_here
```

Reset the evaluation database:

```bash
npm run eval:reset
```

Ingest the evaluation corpus:

```bash
npm run eval:ingest -- eval/corpus/corpus.jsonl
```

Generate a memory report:

```bash
npm run eval:report
```

Run the evaluation:

```bash
npm run eval:run
```

If the native SQLite dependency requires rebuilding:

```bash
npm run eval:rebuild
```

The evaluation database is separate from the application's normal database so evaluation experiments do not modify production/local application memory.

---

# Development Philosophy

Kivi is built around a few core principles:

### 1. Reduce repeated context

The purpose of memory is to reduce how much information the user has to repeat.

### 2. Remember selectively

Not every interaction is valuable enough to persist.

### 3. Keep memory task-specific

Context should only be retrieved when it helps interpret the current request.

### 4. Do not silently guess

Uncertainty should be surfaced instead of converted into false certainty.

### 5. Preserve boundaries

Temporary instructions, durable preferences, application context, and uncertain inference should remain distinct.

### 6. Assist communication, not execution

Kivi improves the user's communication with other software and agents without attempting to replace those systems.

---

# Status

Kivi is currently an experimental implementation focused on validating the **semantic-memory + dictation** architecture.

The current evaluation demonstrates selective memory extraction and explicit contradiction detection, while also identifying areas for improvement in:

- memory deduplication
- memory consolidation
- categorization
- retrieval quality
- temporal reasoning
- transcript calibration
- evaluation coverage

The long-term objective is to make dictation behave less like raw speech-to-text and more like a **context-aware interface for expressing intent**.