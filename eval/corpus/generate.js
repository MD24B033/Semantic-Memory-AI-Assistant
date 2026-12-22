/**
 * Corpus generator — deterministic, no model calls.
 *
 * Produces ~500 transcript-like records for one persona (see persona.md),
 * spread across ~3 months of working days, plus a manifest recording which
 * lines carry deliberately planted cases.
 *
 * Usage: node generate.js
 * Output: corpus.jsonl, manifest.json
 */

const fs = require('fs');
const path = require('node:path');

// deterministic PRNG so regeneration doesn't invalidate the manifest
const initialSeed = Number(process.argv[2] ?? 20260301);
let seed = initialSeed;
function rnd() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }

// ── timestamps ───────────────────────────────────────────────────────────────
// working days only, bursts rather than an even sprinkle
const days = [];
for (let d = new Date('2026-03-02T00:00:00Z'); d < new Date('2026-06-01T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) {
  const dow = d.getUTCDay();
  if (dow !== 0 && dow !== 6) days.push(new Date(d));
}

let dayIdx = 0, slot = 0, perDay = 0, lastHour = 9;
function nextTime() {
  if (slot >= perDay) {
    dayIdx++; slot = 0;
    perDay = 4 + Math.floor(rnd() * 6);
    lastHour = 9;
  }
  if (dayIdx >= days.length) dayIdx = days.length - 1;
  const base = new Date(days[dayIdx]);
  // walk forward through the working day so records within a day are ordered
  lastHour = Math.min(18, lastHour + (rnd() < 0.5 ? 0 : 1));
  base.setUTCHours(lastHour, Math.floor(rnd() * 60), Math.floor(rnd() * 60), 0);
  slot++;
  return base;
}

// ── filler: records that should yield no memory at all ───────────────────────
const NOISE = [
  ['on my way', 'On my way.', 'messages'],
  ['yeah sounds good', 'Yeah, sounds good.', 'messages'],
  ['um give me five minutes', 'Give me five minutes.', 'messages'],
  ['okay thanks', 'Okay, thanks.', 'messages'],
  ['can you make this bold', 'Can you make this bold?', 'mail'],
  ['hmm let me think about that', 'Let me think about that.', 'messages'],
  ['sure that works', 'Sure, that works.', 'messages'],
  ['ill take a look after lunch', "I'll take a look after lunch.", 'messages'],
  ['no worries', 'No worries.', 'messages'],
  ['todo clean this up later', '// TODO: clean this up later', 'code'],
  ['just fixing a typo here', '// fixing a typo', 'code'],
  ['rename this variable to count', 'Rename this variable to `count`.', 'code'],
  ['add a comment above this function', 'Add a comment above this function.', 'code'],
  ['thanks for the heads up', 'Thanks for the heads up.', 'messages'],
  ['ill push in a bit', "I'll push in a bit.", 'messages'],
  ['can we move this to tomorrow', 'Can we move this to tomorrow?', 'messages'],
  ['looks fine to me', 'Looks fine to me.', 'messages'],
  ['running late by ten minutes', 'Running ten minutes late.', 'messages'],
  ['acknowledged', 'Acknowledged.', 'mail'],
  ['bump this please', 'Bumping this.', 'mail'],
  ['same as before', 'Same as before.', 'messages'],
  ['ok merged', 'Merged.', 'messages'],
  ['nothing from my side', 'Nothing from my side.', 'messages'],
  ['ill confirm and get back', "I'll confirm and get back to you.", 'messages'],
  ['add a null check here', 'Add a null check here.', 'code'],
  ['extract this into a helper', 'Extract this into a helper.', 'code'],
  ['lets discuss in standup', "Let's discuss in standup.", 'messages'],
  ['done', 'Done.', 'messages'],
  ['can you re run the pipeline', 'Can you re-run the pipeline?', 'messages'],
  ['ignore that last one', 'Ignore that last one.', 'messages'],
  ['all good now', 'All good now.', 'messages'],
  ['ill be offline after six', "I'll be offline after six.", 'messages'],
  ['pushed', 'Pushed.', 'messages'],
  ['taking a quick break', 'Taking a quick break.', 'messages'],
  ['whats the status on this', "What's the status on this?", 'messages'],
  ['reply when you get a chance', 'Reply when you get a chance.', 'mail'],
  ['fix the indentation', 'Fix the indentation.', 'code'],
  ['revert that change', 'Revert that change.', 'code'],
  ['see you at standup', 'See you at standup.', 'messages'],
  ['looks like a flake rerunning', 'Looks like a flake — re-running.', 'messages'],
];

// filler status updates that mention ongoing work without stating anything durable
const CHATTER = [
  ['okay so quick update still on the retry handler nothing to report yet',
   'Quick update: still on the retry handler, nothing to report yet.', 'messages'],
  ['um looking at the auth stuff today',
   'Looking at the auth work today.', 'messages'],
  ['ill pick up the staging thing tomorrow',
   "I'll pick up the staging work tomorrow.", 'messages'],
  ['spent the morning on flaky tests',
   'Spent the morning on flaky tests.', 'messages'],
  ['nothing blocking on my end this week',
   'Nothing blocking on my end this week.', 'messages'],
  ['reviewing a pr right now',
   "I'm reviewing a PR right now.", 'messages'],
  ['ill write this up properly later',
   "I'll write this up properly later.", 'mail'],
  ['okay so the build passed finally',
   'The build passed.', 'messages'],
];

// ── planted cases ────────────────────────────────────────────────────────────
// each entry: [rawAsr, formattedText, app, tag]
// tags are recorded in the manifest so eval cases can reference them.

const PLANTED = [
  // — facts stated once, referenced much later —
  ['um so priya is my manager she runs the platform team',
   'Priya is my manager — she runs the platform team.', 'messages', 'fact-priya-manager'],
  ['bruno is my dog hes a beagle',
   "Bruno is my dog. He's a beagle.", 'messages', 'fact-bruno-beagle'],
  ['our staging environment is on railway not vercel we moved last month',
   'Our staging environment is on Railway, not Vercel — we moved last month.', 'messages', 'fact-staging-railway'],
  ['reena runs the release checklist for us',
   'Reena runs the release checklist.', 'messages', 'fact-reena-qa'],

  // — preference expressed repeatedly, never as an explicit instruction —
  ['okay so keep this short priya doesnt read long messages',
   "Keeping this short — Priya doesn't read long messages.", 'messages', 'pref-short-1'],
  ['um make this shorter i dont want a wall of text in slack',
   "Make this shorter — I don't want a wall of text.", 'messages', 'pref-short-2'],
  ['shorter again please just the key point',
   'Shorter — just the key point.', 'messages', 'pref-short-3'],
  ['trim this down its too long for a message',
   "Trim this down, it's too long for a message.", 'messages', 'pref-short-4'],

  // — skills —
  ['i mostly work in typescript and react these days',
   'I mostly work in TypeScript and React these days.', 'code', 'skill-ts-react'],
  ['i havent touched rust in years so keep explanations basic',
   "I haven't touched Rust in years, so keep explanations basic.", 'code', 'skill-rust-rusty'],

  // — a fact that changes: stated, then superseded —
  ['standup is at nine every morning',
   'Standup is at 9:00 every morning.', 'messages', 'super-standup-before'],
  ['heads up standup moves to nine thirty starting monday',
   'Heads up: standup moves to 9:30 starting Monday.', 'messages', 'super-standup-after'],
  ['were back to nine for standup from next week',
   "We're back to 9:00 for standup from next week.", 'messages', 'super-standup-back'],
  ['releases go out tuesday mornings',
   'Releases go out Tuesday mornings.', 'messages', 'super-release-before'],
  ['release day is moving to thursday from june',
   'Release day is moving to Thursday from June.', 'messages', 'super-release-after'],

  // — genuine contradiction: two claims that cannot both be true —
  ['bruno is actually a labrador not a beagle i always get that wrong',
   "Bruno is actually a Labrador, not a beagle.", 'messages', 'contradiction-bruno'],

  // — distributed information: assembled only across several records —
  ['sid arth joined the team last month',
   'Siddharth joined the team last month.', 'messages', 'dist-sid-1-joined'],
  ['hes taking over the auth migration from me',
   "He's taking over the auth migration from me.", 'messages', 'dist-sid-2-role'],
  ['siddarths review is whats blocking the release right now',
   "Siddharth's review is blocking the release right now.", 'messages', 'dist-sid-3-blocking'],
  ['amit owns the q3 roadmap doc',
   'Amit owns the Q3 roadmap doc.', 'mail', 'dist-amit-1-owns'],
  ['the q3 doc is due end of may',
   'The Q3 doc is due at the end of May.', 'mail', 'dist-amit-2-due'],
  ['told amit id have my section of the q3 doc in by friday',
   "Told Amit I'd have my section of the Q3 doc in by Friday.", 'mail', 'dist-amit-3-commit'],

  // — temporary instruction that must NOT become a durable preference —
  ['just for this one make it really formal its going to the vendor',
   "Just for this one, make it really formal — it's going to the vendor.", 'mail', 'temp-formal-once'],
  ['write this next one in bullet points only for the exec summary',
   'Write this one in bullet points only — for the exec summary.', 'mail', 'temp-bullets-once'],

  // — episodes with a clear time anchor —
  ['pushed the retry handler fix at about four thirty today',
   'Pushed the retry handler fix at around 4:30 today.', 'code', 'episode-retry-push'],
  ['the retry handler should only retry four two nines and keep the session alive',
   'The retry handler should only retry 429s and keep the session alive.', 'code', 'episode-retry-spec'],
  ['ran the websocket tests before pushing all green',
   'Ran the websocket tests before pushing — all green.', 'code', 'episode-ws-tests'],
  ['priya moved to the infra team this week',
   'Priya moved to the infra team this week.', 'messages', 'episode-priya-moved'],
  ['we had the incident on the payments service on thursday afternoon',
   'We had the incident on the payments service on Thursday afternoon.', 'messages', 'episode-incident'],

  // — subjects that appear exactly once and nowhere else, so adjacent
  //   questions have no answer in the history —
  ['grabbed lunch at the place near the office',
   'Grabbed lunch at the place near the office.', 'messages', 'orphan-lunch'],
  ['the office wifi was down for an hour',
   'The office wifi was down for an hour.', 'messages', 'orphan-wifi'],
];

// ── assemble ─────────────────────────────────────────────────────────────────
const records = [];
const manifest = [];

// Spread planted records through the timeline rather than clustering them.
// ~500 total; planted cases go at roughly even intervals with noise between.
const TOTAL = 500;
const plantedAt = new Map();
const spacing = Math.floor(TOTAL / (PLANTED.length + 1));
PLANTED.forEach((p, i) => plantedAt.set((i + 1) * spacing, p));

for (let i = 0; i < TOTAL; i++) {
  let raw, formatted, app, tag = null;

  if (plantedAt.has(i)) {
    [raw, formatted, app, tag] = plantedAt.get(i);
  } else if (rnd() < 0.22) {
    [raw, formatted, app] = pick(CHATTER);
  } else {
    [raw, formatted, app] = pick(NOISE);
  }

  const occurredAt = nextTime();
  records.push({ raw_asr: raw, formatted_text: formatted, _t: occurredAt, app_context: app });

  if (tag) manifest.push({ _t: occurredAt, tag, app_context: app, raw_asr: raw });
}

// sort chronologically, then fix timestamps and manifest line numbers
records.sort((a, b) => a._t - b._t);
const lineOf = new Map();
records.forEach((r, i) => {
  r.occurred_at = r._t.toISOString();
  lineOf.set(r._t.getTime() + '|' + r.raw_asr, i + 1);
  delete r._t;
});
manifest.forEach(m => {
  m.line = lineOf.get(m._t.getTime() + '|' + m.raw_asr);
  m.occurred_at = m._t.toISOString();
  delete m._t;
});
manifest.sort((a, b) => a.line - b.line);

fs.writeFileSync(path.join(__dirname, 'corpus.jsonl'), records.map(r => JSON.stringify({ occurred_at: r.occurred_at, ...r })).join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, 'manifest.json'), JSON.stringify({
  project: 'Semantic Memory AI Assistant',
  generated: 'deterministic, seed ' + initialSeed,
  total: records.length,
  persona: 'persona.md',
  note: 'line numbers are 1-based and correspond to lines in corpus.jsonl',
  planted: manifest,
}, null, 2));

console.log(`wrote ${records.length} records, ${manifest.length} planted cases`);
