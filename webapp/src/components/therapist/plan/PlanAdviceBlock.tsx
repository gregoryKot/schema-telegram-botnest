import { useRef, useState, type ReactNode } from 'react';
import { useTr } from '../../../utils/addressForm';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { PlanSourceLink } from './planSource';
import { Skeleton } from '../../Skeleton';
import { SignArt } from '../../art/SignArt';
import { ConceptGuideBlock } from '../concept/ConceptGuideBlock';
import { useGuideClient } from '../guide/guideClientContext';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import { planAdviceCount } from './planAdviceCount';
import { PlanAdviceNoteRows } from './PlanAdviceNoteRows';

/**
 * «Справочник советует» вкладки «План работы» — свёрнутая строка правой колонки (число и серые знаки записей): схемы, режимы и запросы
 * клиента строками, под ними заметки «Для терапевта», тап — лист записи («В план» там); у строки «в плане: N». По первой загрузке:
 * план пуст — раскрыт, есть пункты — свёрнут; дальше только рукой. `footer` («Найти в справочнике») — в конце раскрытой, иначе под блоком.
 */
export function PlanAdviceBlock({ items, openSource, onOpenConcept, footer }: {
  items: readonly PlanItem[] | null; openSource: (open: NonNullable<PlanSourceLink['open']>) => void; onOpenConcept: () => void; footer?: ReactNode;
}) {
  const tr = useTr();
  const ctx = useGuideClient();
  const texts = useGuide();
  const [open, setOpen] = useState<boolean | null>(null);
  const initial = useRef<boolean | null>(null);
  if (!ctx) return <>{footer}</>;
  if (items === null || texts === undefined) {
    return <div className="pl-advice" aria-hidden><Skeleton width="100%" height={60} radius={12} /></div>;
  }
  const total = ctx.modeIds.length + ctx.schemaIds.length + ctx.concernIds.length;
  if (total === 0) {
    if (items.length === 0) return <>{footer}</>; // у пустого плана своё пустое состояние со справочником
    return (
      <>
        <p className="ds-sub pl-advice">
          {tr('Отметь', 'Отметьте')} схемы, режимы и запрос в концептуализации — здесь появятся советы справочника.{' '}
          <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={onOpenConcept}>К концептуализации</button>
        </p>
        {footer}
      </>
    );
  }
  const expanded = open ?? (initial.current ??= items.length === 0); // по первой загрузке, дальше — рукой
  const signs = [...ctx.modeIds.map((id) => modeGuideLook(id).sign), ...ctx.schemaIds.map((id) => schemaGuideLook(id)?.sign)]
    .filter((s): s is NonNullable<typeof s> => !!s).filter((s, i, all) => all.indexOf(s) === i).slice(0, 3);
  return (
    <section className={`tcp-fold pl-advice${expanded ? ' is-open' : ''}`} aria-label="Справочник советует">
      <button type="button" className="ds-list-row ds-list-row--hover tcp-fold-head" aria-expanded={expanded} aria-label={`Справочник советует · ${total}`} onClick={() => setOpen(!expanded)}>
        <span className="tcp-fold-label"><span className="tcp-fold-title">Справочник советует</span><span className="tcp-fold-count">{total}</span></span>
        <span className="tcp-fold-signs" aria-hidden>{signs.map((s) => <SignArt key={s} sign={s} size="row" />)}</span>
        <span className="ds-fold-chev tcp-fold-chev" aria-hidden />
      </button>
      {expanded && (
        <div className="pl-advice-body">
          <ConceptGuideBlock
            from="plan_advice" onOpenConcern={(id) => openSource({ kind: 'concern', id })}
            guide={{ onOpenMode: (id) => openSource({ kind: 'mode', id }), onOpenSchema: (id) => openSource({ kind: 'schema', id }), onOpenTechnique: (id) => openSource({ kind: 'technique', id }) }}
            extra={({ kind, id }) => { const n = planAdviceCount(items, kind, id); return n > 0 ? <span className="ds-sub">в плане: {n}</span> : null; }}
          />
          <PlanAdviceNoteRows openSource={openSource} extra={(id) => { const n = planAdviceCount(items, 'note', id); return n > 0 ? <span className="ds-sub">в плане: {n}</span> : null; }} />
          {footer}
        </div>
      )}
    </section>
  );
}
