import { useRef, useState } from 'react';
import { useTr } from '../../../utils/addressForm';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { PlanSourceLink } from './planSource';
import { Skeleton } from '../../Skeleton';
import { pluralRu } from '../../../../../shared/src/utils/pluralRu';
import { BlankRow } from '../blank/BlankRow';
import { ConceptGuideBlock } from '../concept/ConceptGuideBlock';
import { useGuideClient } from '../guide/guideClientContext';
import { planAdviceCount } from './planAdviceCount';
import { PlanAdviceNoteRows } from './PlanAdviceNoteRows';

/**
 * «Справочник советует» — строка раздела «Подсказки» (справа число записей): схемы, режимы и запросы клиента строками, под ними заметки
 * «Для терапевта», тап по строке-заголовку раскрывает; тап по записи — лист («В план» там); у записи «в плане: N». По первой загрузке:
 * план пуст — раскрыт, есть пункты — свёрнут; дальше только рукой.
 */
export function PlanAdviceBlock({ items, openSource, onOpenConcept }: {
  items: readonly PlanItem[] | null; openSource: (open: NonNullable<PlanSourceLink['open']>) => void; onOpenConcept: () => void;
}) {
  const tr = useTr();
  const ctx = useGuideClient();
  const texts = useGuide();
  const [open, setOpen] = useState<boolean | null>(null);
  const initial = useRef<boolean | null>(null);
  if (!ctx) return null;
  if (items === null || texts === undefined) {
    return <div className="pl-advice" aria-hidden><Skeleton width="100%" height={44} radius={12} /></div>;
  }
  const total = ctx.modeIds.length + ctx.schemaIds.length + ctx.concernIds.length;
  if (total === 0) {
    if (items.length === 0) return null; // у пустого плана своё пустое состояние со справочником
    return (
      <p className="ds-sub pl-advice">
        {tr('Отметь', 'Отметьте')} схемы, режимы и запрос в концептуализации — здесь появятся советы справочника.{' '}
        <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={onOpenConcept}>К концептуализации</button>
      </p>
    );
  }
  const expanded = open ?? (initial.current ??= items.length === 0); // по первой загрузке, дальше — рукой
  return (
    <section className="pl-advice" aria-label="Справочник советует">
      <BlankRow
        title="Справочник советует" right={`${total} ${pluralRu(total, 'запись', 'записи', 'записей')}`} onClick={() => setOpen(!expanded)}
        rowProps={{ 'aria-expanded': expanded, 'aria-label': `Справочник советует · ${total}` }}
      />
      {expanded && (
        <div className="pl-advice-body">
          <ConceptGuideBlock
            from="plan_advice" onOpenConcern={(id) => openSource({ kind: 'concern', id })}
            guide={{ onOpenMode: (id) => openSource({ kind: 'mode', id }), onOpenSchema: (id) => openSource({ kind: 'schema', id }), onOpenTechnique: (id) => openSource({ kind: 'technique', id }) }}
            extra={({ kind, id }) => { const n = planAdviceCount(items, kind, id); return n > 0 ? <span className="ds-sub">в плане: {n}</span> : null; }}
          />
          <PlanAdviceNoteRows openSource={openSource} extra={(id) => { const n = planAdviceCount(items, 'note', id); return n > 0 ? <span className="ds-sub">в плане: {n}</span> : null; }} />
        </div>
      )}
    </section>
  );
}
