import { describe, expect, it } from 'vitest';
import { ALL_MODES, ALL_SCHEMAS } from '../schemaTherapyData';
import { PRACTICE_NOTE_LINKS, withNoteLinks } from './practiceNoteLinks';
import { PRACTICE_NOTE_CONCERNS } from './noteLinks/concerns';
import { buildPracticeNotes } from './practiceArntzAll';
import {
  buildTechniqueGuides,
  concernNoteLinks,
  practiceNotes,
} from './index';

const tr = (t: string) => t;

describe('связи заметок «Для терапевта»', () => {
  it('каждый ключ таблицы — существующая заметка', () => {
    const ids = new Set(buildPracticeNotes(tr).map((n) => n.id));
    expect(Object.keys(PRACTICE_NOTE_LINKS).filter((k) => !ids.has(k))).toEqual(
      [],
    );
  });

  it('practiceNotes отдаёт поля связей, заметка без строки остаётся прежней', () => {
    const [first] = buildPracticeNotes(tr);
    expect(withNoteLinks([{ ...first, id: 'no_such_note' }])[0].modeIds).toBe(
      undefined,
    );
    const linked = practiceNotes(tr).filter(
      (n) => n.modeIds || n.schemaIds || n.techniques,
    );
    expect(linked.length).toBe(Object.keys(PRACTICE_NOTE_LINKS).length);
  });

  it('id в полях — существующие режимы, схемы и техники', () => {
    const modes = new Set(ALL_MODES.map((m) => m.id));
    const schemas = new Set(ALL_SCHEMAS.map((s) => s.id));
    const techs = new Set(buildTechniqueGuides(tr).map((t) => t.id));
    const bad = Object.entries(PRACTICE_NOTE_LINKS).flatMap(([id, l]) => [
      ...(l.modeIds ?? [])
        .filter((x) => !modes.has(x))
        .map((x) => `${id}:${x}`),
      ...(l.schemaIds ?? [])
        .filter((x) => !schemas.has(x))
        .map((x) => `${id}:${x}`),
      ...(l.techniques ?? [])
        .filter((x) => !techs.has(x))
        .map((x) => `${id}:${x}`),
    ]);
    expect(bad).toEqual([]);
  });

  it('заметка с concernIds видна со статьи запроса (сохранил → нашёл)', () => {
    const ids = new Set(buildPracticeNotes(tr).map((n) => n.id));
    expect(
      Object.keys(PRACTICE_NOTE_CONCERNS).filter((k) => !ids.has(k)),
    ).toEqual([]);
    const of = (c: string) => concernNoteLinks(tr, c).map((l) => l.id);
    expect(of('eating_disorders')).toContain('eating_assessment');
    expect(of('bpd')).toContain('crisis_call');
    expect(of('couples')).toContain('couple_therapy_stages');
    expect(of('older_adults')).toEqual([]);
  });
});
