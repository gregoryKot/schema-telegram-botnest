import type { ReactNode } from 'react';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { PlanSourceLink } from './planSource';
import { useTr } from '../../../utils/addressForm';
import { GuideLinkRows } from '../guide/GuideLinkRows';
import { useGuideClient } from '../guide/guideClientContext';
import { practiceNoteLook } from '../guide/guideLook';
import { trackGuideOpen } from '../concept/conceptGuideRows';
import { planAdviceNotes } from './planAdviceNotes';

/** Заметки «Для терапевта» про режимы и схемы клиента строками под блоком «Справочник советует»: тап — лист заметки. */
export function PlanAdviceNoteRows({ openSource, extra }: {
  openSource: (open: NonNullable<PlanSourceLink['open']>) => void; extra?: (id: string) => ReactNode;
}) {
  const ctx = useGuideClient();
  const texts = useGuide();
  const tr = useTr();
  if (!ctx || !texts) return null;
  const notes = planAdviceNotes(texts.practiceNotes(tr), ctx);
  if (notes.length === 0) return null;
  const byId = new Map(notes.map((n) => [n.id, n]));
  return (
    <section aria-label="Заметки для терапевта" className="gd-concept-block">
      <GuideLinkRows
        items={notes.map((n) => ({ id: n.id, name: n.title, sub: 'Для терапевта' }))}
        look={(id) => { const n = byId.get(id); return n ? practiceNoteLook(n) : null; }}
        onOpen={(id) => { trackGuideOpen('plan_advice', 'note'); openSource({ kind: 'note', id }); }}
        extra={extra}
      />
    </section>
  );
}
