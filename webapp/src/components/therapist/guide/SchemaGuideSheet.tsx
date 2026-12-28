import type { CSSProperties } from 'react'; import { sheetVars } from '../../../../../shared/src/theme/paperSheet';
import { getModeById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { getProposedModeById } from '../../../../../shared/src/schemaTherapy/content/modeProposed';
import { COPING_STYLES, type CopingStyleId } from '../../../../../shared/src/schemaTherapy/guide/copingStyles';
import type { SchemaGuideView } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { GuideSection } from './GuideSection';
import { GuidePoints } from './GuidePoints';
import { GuideRelated, type NoteLinkProps } from './GuideRelated';
import { GuideSheet, type GuideSheetActions } from './GuideTabbedSheet';
import { modeGuideLook, schemaGuideLook } from './guideLook';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { articleAddress } from './marks/guideMarkModel';
import { interventionSeed, pointLabel } from './guidePlan';
import { PlanButton } from './PlanButton';
import { GuideClientBadge } from './GuideClientBadge';

/** «Про клиента» у стиля копинга (#1484): из карточки клиента — его имя у отмеченных стилей. */
export interface SchemaCopingMarks {
  onMark: (style: CopingStyleId) => void;
  clientName?: string;
  marked?: (style: CopingStyleId) => boolean;
}

type Props = GuideSheetActions & { schemaName: string; label?: string; view: SchemaGuideView; coping?: SchemaCopingMarks; onOpenMode?: (modeId: string) => void; onOpenConcern?: (concernId: string) => void } & NoteLinkProps;

/**
 * Лист схемы (#995) вкладками GuideSheet: герой со знаком домена (schemaGuideLook); «Кратко» — суть, потребность, типичные режимы строками, и неофициальные (id без режима пропускается);
 * «На сессии» — фраза репарентинга и реплики `voice` (кавычки ставит лист), техники, «В кабинете», «Что делать» (у пункта — «В план»);
 * «Задания»; «Теория» — «Где застревают», под «Подробнее» копинг тремя стилями и общее для домена. Пустой раздел не рисуется.
 */
export function SchemaGuideSheet({ schemaName, label = 'Схема', view, coping: marks, onOpenMode, onOpenConcern, noteLinks = [], onOpenNote, ...actions }: Props) {
  const { guide, domainNote } = view;
  const at = articleAddress('schema', guide.schemaId);
  // Три стиля копинга — порядок справочника; пустая строка не показывается.
  const coping = COPING_STYLES.filter((s) => guide.coping[s.id].trim());
  const modes = guide.modeIds.flatMap((id) => { const m = getModeById(id) ?? getProposedModeById(id); return m ? [{ id, name: m.name }] : []; });
  const interventions = guide.interventions.filter((i) => i.trim());
  const { onPlan } = actions;
  // «В план» у каждого пункта: пункты — разные действия, в план идут по одному.
  const planPoint = onPlan && ((text: string) => <PlanButton label={pointLabel(text)} onClick={() => onPlan(interventionSeed(text))} />);
  const copingList = coping.length > 0 && (
    <dl className="gd-coping">
      {coping.map((s) => {
        const on = !!marks?.clientName && !!marks.marked?.(s.id);
        return (
          <div key={s.id} className={on ? 'gd-coping-on' : undefined} style={on ? sheetVars(s.hue) as CSSProperties : undefined}>
            <dt className="gd-text gd-text--strong">
              {s.label}
              {on && <span className="gd-coping-who"> · отмечено у {marks?.clientName}</span>}
            </dt>
            <dd className="gd-text">
              {guide.coping[s.id]}
              {marks && (
                <button type="button" className="ds-link gd-plan" aria-label={`Про клиента: ${s.label}`} onClick={() => marks.onMark(s.id)}>
                  {on ? 'Изменить или снять' : 'Про клиента'}
                </button>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
  return (
    <GuideSheet
      label={label} title={schemaName} lede={guide.essence} voice={[guide.reparenting, ...(guide.voice ?? [])]} view={view} {...actions}
      look={schemaGuideLook(guide.schemaId)} badge={<GuideClientBadge kind="schema" id={guide.schemaId} />} at={at} article={{ kind: 'schema', id: guide.schemaId }}
      moreParts={[
        { title: 'Копинг', children: copingList || undefined },
        { title: 'Общее для домена', text: domainNote, address: at('domainNote') },
      ]}
      lead={<GuideSection title="Потребность" text={guide.need} address={at('need')} />}
      related={<GuideRelated groups={[
        { kind: 'mode', address: at('modeIds'), items: modes, look: modeGuideLook, onOpen: onOpenMode },
        { kind: 'concern', items: onOpenConcern ? view.concerns : [], look: concernGuideLook, onOpen: onOpenConcern },
        { kind: 'note', items: onOpenNote ? noteLinks : [], onOpen: onOpenNote },
      ]} />}
    >
      <GuideSection title="В кабинете" text={guide.inSession} address={at('inSession')} />
      {interventions.length > 0 && (
        <GuideSection title="Что делать" address={at('interventions')}>
          <GuidePoints items={interventions} action={planPoint} />
        </GuideSection>
      )}
    </GuideSheet>
  );
}
