# Semantic Memory AI Assistant evaluation corpus

500 transcript-like records for one synthetic user, covering roughly three
months of working days (3 March – 29 May 2026).

## Files

| file | what it is |
|---|---|
| `persona.md` | the person the corpus belongs to — people, projects, habits |
| `corpus.jsonl` | the records, one JSON object per line, chronologically ordered |
| `manifest.json` | which lines carry deliberately planted cases, and what each tests |
| `generate.js` | the generator |

## Regenerating

Run `npm run corpus:generate` from the project root or use these commands from `eval/corpus`. Both write the dataset and manifest beside the generator.

```
node generate.js           # default seed 20260301
node generate.js 12345     # any other seed
```

Deterministic: the same seed always produces byte-identical output. Changing
the seed reshuffles which records land where, so `manifest.json` line numbers
change with it — any evaluation cases referencing specific lines need updating.

## Record shape

```json
{
  "raw_asr": "okay so quick update still on the retry handler nothing to report yet",
  "formatted_text": "Quick update: still on the retry handler, nothing to report yet.",
  "occurred_at": "2026-03-03T10:31:55.000Z",
  "app_context": "messages"
}
```

`formatted_text` is included so import can skip the formatting model call.
`app_context` is one of `messages`, `mail`, `code`.

## What is planted, and why

The large majority of records are unremarkable — acknowledgements, one-line
code instructions, status chatter — and should produce no memory at all. If
extraction fires on most of them, the criterion is not selecting.

The 31 tagged records in `manifest.json` are deliberate. By group:

| tag prefix | tests |
|---|---|
| `fact-` | a fact stated once, referenced much later |
| `pref-short-1..4` | a preference expressed four times across weeks, never as an explicit instruction — should become durable only after repetition |
| `skill-` | stated skill and stated gap |
| `super-standup-*` | a fact that changes twice: 9:00 → 9:30 → 9:00 |
| `super-release-*` | release day moves Tuesday → Thursday |
| `contradiction-bruno` | contradicts `fact-bruno-beagle` — cannot both be true |
| `dist-sid-1..3` | a person introduced, their role established later, a decision about them later still — only answerable by assembling three records |
| `dist-amit-1..3` | same shape, across mail |
| `temp-` | one-off instructions that must **not** become durable preferences |
| `episode-` | events with a clear time anchor |
| `orphan-` | subjects appearing exactly once, so adjacent questions have no answer in the history |

Planted records appear in causal order — the superseding statement always
comes after the one it supersedes.

## Known limitations

- Noise records are drawn from a fixed pool, so the filler repeats. Raw text is
  less varied than real dictation; the planted cases are what the evaluation
  turns on.
- App distribution is skewed toward `messages` (382 / 77 / 41).
- ASR errors are present but sparse — mainly name mishearings in the
  `dist-sid-*` chain.
