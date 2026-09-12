// Reads and writes for styles, dictionary and shortcuts — the configuration
// tables format.ts reads from when it formats a dictation. Separate from
// memory/store.ts because these are user-authored settings, not extracted
// knowledge about the user.

import { getDb } from '../db';
import type { AppContext, DictionaryEntry, Shortcut, Style } from '../../shared/types';

interface StyleRow {
  app_context: string;
  style_definition: string;
}

function toStyle(r: StyleRow): Style {
  let instructions = r.style_definition;
  try {
    const parsed = JSON.parse(r.style_definition);
    instructions = typeof parsed === 'string' ? parsed : parsed.instructions ?? r.style_definition;
  } catch {
    // stored as a plain, non-JSON string — used as-is
  }
  return { appContext: r.app_context, instructions };
}

export function listStyles(): Style[] {
  const rows = getDb()
    .prepare(`SELECT * FROM styles ORDER BY app_context`)
    .all() as StyleRow[];
  return rows.map(toStyle);
}

export function upsertStyle(appContext: AppContext, instructions: string): Style {
  getDb()
    .prepare(
      `INSERT INTO styles (app_context, style_definition) VALUES (?, ?)
         ON CONFLICT(app_context) DO UPDATE SET style_definition = excluded.style_definition`
    )
    .run(appContext, JSON.stringify({ instructions }));
  return { appContext, instructions };
}

export function deleteStyle(appContext: AppContext): void {
  getDb().prepare(`DELETE FROM styles WHERE app_context = ?`).run(appContext);
}

interface DictionaryRow {
  word: string;
  transformed_word: string;
}

function toDictionaryEntry(r: DictionaryRow): DictionaryEntry {
  return { word: r.word, transformedWord: r.transformed_word };
}

export function listDictionary(): DictionaryEntry[] {
  const rows = getDb()
    .prepare(`SELECT * FROM dictionary ORDER BY word`)
    .all() as DictionaryRow[];
  return rows.map(toDictionaryEntry);
}

export function upsertDictionaryEntry(word: string, transformedWord: string): DictionaryEntry {
  getDb()
    .prepare(
      `INSERT INTO dictionary (word, transformed_word) VALUES (?, ?)
         ON CONFLICT(word) DO UPDATE SET transformed_word = excluded.transformed_word`
    )
    .run(word, transformedWord);
  return { word, transformedWord };
}

export function deleteDictionaryEntry(word: string): void {
  getDb().prepare(`DELETE FROM dictionary WHERE word = ?`).run(word);
}

export function listShortcuts(): Shortcut[] {
  return getDb().prepare(`SELECT * FROM shortcuts ORDER BY phrase`).all() as Shortcut[];
}

export function upsertShortcut(phrase: string, expansion: string): Shortcut {
  getDb()
    .prepare(
      `INSERT INTO shortcuts (phrase, expansion) VALUES (?, ?)
         ON CONFLICT(phrase) DO UPDATE SET expansion = excluded.expansion`
    )
    .run(phrase, expansion);
  return { phrase, expansion };
}

export function deleteShortcut(phrase: string): void {
  getDb().prepare(`DELETE FROM shortcuts WHERE phrase = ?`).run(phrase);
}
