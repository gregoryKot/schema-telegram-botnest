// Режим, схема или техника → заметки «Для терапевта», где они названы; id — из kb/linksNotes.ts, здесь только названия.
import { notesLinkingTo } from '../kb/concernLinks';
import type { GuideBacklink } from './backlinks';
import { practiceNotes } from './index';
import type { Tr } from './types';

export function noteBacklinks(
  tr: Tr,
  to: 'mode' | 'schema' | 'technique',
  id: string,
): GuideBacklink[] {
  const ids = new Set(notesLinkingTo(to, id));
  return practiceNotes(tr)
    .filter((n) => ids.has(n.id))
    .map((n) => ({ id: n.id, name: n.title }));
}
