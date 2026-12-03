// Рёбра заметок «Для терапевта» (PracticeNote.modeIds/schemaIds/techniques/concernIds): отдельно от links.ts, чтобы файл не пух.
import { practiceNotes } from '../guide/index';
import type { Tr } from '../guide/types';
import { each } from './linksEach';
import type { KbLink } from './links';

const tr: Tr = (t) => t;

export const NOTE_LINKS: readonly KbLink[] = [
  {
    from: 'note',
    field: 'modeIds',
    to: 'mode',
    pairs: () =>
      each(
        practiceNotes(tr),
        (g) => g.id,
        (g) => g.modeIds,
      ),
  },
  {
    from: 'note',
    field: 'schemaIds',
    to: 'schema',
    pairs: () =>
      each(
        practiceNotes(tr),
        (g) => g.id,
        (g) => g.schemaIds,
      ),
  },
  {
    from: 'note',
    field: 'techniques',
    to: 'technique',
    pairs: () =>
      each(
        practiceNotes(tr),
        (g) => g.id,
        (g) => g.techniques,
      ),
  },
  {
    from: 'note',
    field: 'concernIds',
    to: 'concern',
    pairs: () =>
      each(
        practiceNotes(tr),
        (g) => g.id,
        (g) => g.concernIds,
      ),
  },
];
