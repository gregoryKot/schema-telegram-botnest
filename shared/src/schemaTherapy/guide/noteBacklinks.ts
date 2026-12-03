// Режим, схема, техника или запрос → заметки «Для терапевта», где они названы; id — из kb/linksNotes.ts, здесь только названия.
import { notesLinkingTo, type NoteTarget } from '../kb/concernLinks';
import type { GuideBacklink } from './backlinks';
import { practiceNotes } from './index';
import type { Tr } from './types';

export function noteBacklinks(
  tr: Tr,
  to: NoteTarget,
  id: string,
): GuideBacklink[] {
  const ids = new Set(notesLinkingTo(to, id));
  return practiceNotes(tr)
    .filter((n) => ids.has(n.id))
    .map((n) => ({ id: n.id, name: n.title }));
}
