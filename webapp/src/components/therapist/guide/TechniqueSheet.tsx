import type { MutableRefObject } from 'react';
import type { TechniqueGuide } from '../../../../../shared/src/schemaTherapy/guide';
import type { GuideUsageGroup } from '../../../../../shared/src/schemaTherapy/guide/backlinks';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import type { SheetBack } from '../ConceptFullscreenSheet';
import { GuideSection } from './GuideSection';
import { GuideDivergences } from './GuideDivergences';
import { GuideCautions } from './GuideCautions';
import { modeGuideLook, schemaGuideLook, techniqueGuideLook } from './guideLook';
import { GuidePoints, GuideVoice } from './GuidePoints';
import { GuideRelated, type NoteLinkProps, type RelatedGroup } from './GuideRelated';
import { GuidePage } from './GuideSheet';
import { GuideClientBadge } from './GuideClientBadge';
import { TechniqueMarkRow, type TechniqueMarkProps } from './TechniqueMarkRow';
import { MMIcon } from '../../modeMapIcons';
import { articleAddress } from './marks/guideMarkModel';

const LOOKS = { mode: modeGuideLook, schema: schemaGuideLook, concern: concernGuideLook };

/**
 * Лист техники (#995) вкладками: «Кратко» — «Когда не делать» жёлтой плашкой (GuideCautions), остаток сути, когда применять, «Связано» (режимы, схемы и запросы чипами, тап — их лист); «Как проводить» — «Что сказать клиенту» и шаги крупными
 * номерами; «Теория» — исследования, `more` и источники. `mark` — лист открыт из схемы случая или журнала:
 * «Делали сегодня» и «журнал →» (TechniqueMarkRow); `onPlan` — кнопка «В план клиента» первой на «Кратко», выше «Когда не делать»: из карточки — в план её клиента, из «Справочника» — лист с выбором клиентов (PlanAddSheet); `backRef` — goBack листа для «журнал →» (useConceptGuide).
 */
export function TechniqueSheet({ technique: t, usages = [], mark, onPlan, onOpenMode, onOpenSchema, onOpenConcern, noteLinks = [], onOpenNote, onClose, backRef }: NoteLinkProps & {
  technique: TechniqueGuide; usages?: GuideUsageGroup[]; mark?: TechniqueMarkProps; onPlan?: () => void; onClose: () => void;
  onOpenMode?: (id: string) => void; onOpenSchema?: (id: string) => void; onOpenConcern?: (id: string) => void; backRef?: MutableRefObject<SheetBack | null>;
}) {
  const open = { mode: onOpenMode, schema: onOpenSchema, concern: onOpenConcern };
  const used: RelatedGroup[] = [
    ...usages.map((g) => ({ kind: g.kind, items: g.items, look: LOOKS[g.kind], onOpen: open[g.kind] })),
    { kind: 'note', items: onOpenNote ? noteLinks : [], onOpen: onOpenNote },
  ];
  const at = articleAddress('technique', t.id);
  return (
    <GuidePage
      label={t.approach ? `Из другого подхода · ${t.approach}` : 'Техника'} title={t.name} lede={t.summary} onClose={onClose} backRef={backRef}
      look={techniqueGuideLook(t)} badge={<GuideClientBadge technique={t.id} />} more={t.more} sources={t.sources}
      alert={(
        <>
          {onPlan && (
            <button type="button" className="ds-btn ds-btn--secondary gd-plan-main" onClick={onPlan}>
              <MMIcon name="plus" size={16} />В план клиента
            </button>
          )}
          {t.cautions?.trim() && <div className="gd-caution"><GuideCautions title="Когда не делать" text={t.cautions} address={at('cautions')} /></div>}
        </>
      )}
      tabs={{ kind: 'technique', articleId: t.id, panels: {
        brief: (
          <>
            {mark && <TechniqueMarkRow {...mark} />}
            <GuideSection title="Когда" text={t.when} address={at('when')} />
            <GuideSection title="В схема-терапии" text={t.pairsWith} address={at('pairsWith')} />
            <GuideRelated address={at('usages')} groups={used} />
          </>
        ),
        steps: (
          <>
            <GuideVoice lines={t.voice} address={at('voice')} />
            <GuideSection title="Как проводить" address={at('steps')}>{t.steps.length > 0 && <GuidePoints items={t.steps} ordered />}</GuideSection><GuideDivergences ids={t.divergenceIds} address={at('divergences')} />
          </>
        ),
        theory: <GuideSection title="Исследования" text={t.evidence} address={at('evidence')} />,
      } }}
    />
  );
}
