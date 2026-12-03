import { describe, expect, it } from 'vitest';
import { noteBacklinks } from './noteBacklinks';
import { practiceNotes } from './index';

const tr = (t: string) => t;

describe('noteBacklinks: заметки «Для терапевта» на листах режима, схемы и техники', () => {
  const notes = practiceNotes(tr);

  it.each([
    ['mode', 'modeIds'],
    ['schema', 'schemaIds'],
    ['technique', 'techniques'],
  ] as const)(
    '%s: заметка, назвавшая запись в %s, есть в обратных ссылках',
    (to, field) => {
      const note = notes.find((n) => (n[field]?.length ?? 0) > 0)!;
      const target = note[field]![0];
      expect(noteBacklinks(tr, to, target)).toContainEqual({
        id: note.id,
        name: note.title,
      });
    },
  );

  it('запись, на которую заметки не ссылаются, — пусто', () => {
    expect(noteBacklinks(tr, 'mode', 'no_such_mode')).toEqual([]);
  });
});
