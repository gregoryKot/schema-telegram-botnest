import { useState, type ReactNode, type RefObject } from 'react';
import { api } from '../../../api';
import type { BetweenSessionsItem } from '../../../../../shared/src/schemaTherapy/guide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import type { GuideTask } from '../../../../../shared/src/therapy/conceptGraph/guideHistory';
import type { TechniqueJournalEntry } from '../../../../../shared/src/therapy/conceptGraph/techniqueJournal';
import type { SheetBack } from '../ConceptFullscreenSheet';
import type { AssignPreset } from '../assignTemplates';
import { usePlanDraft, type PlanFn } from './usePlanDraft';
import { guideAssignPreset } from './guideAssign';
import { betweenRubricSeed, sessionSeed, techniqueDraft } from './guidePlan';
import { guideJournal, type GuideGraph } from './guideJournal';
import { ConceptGuideEntry } from './ConceptGuideEntry';
import { GuideBackContext, GuideNestedContext } from './guideNested';
import { GuideTextsPreload } from './GuideTextsPreload';
import { useGuideStack, type GuideEntry, type GuideTarget } from './useGuideStack';
import { CopingMarkSheet } from './CopingMarkSheet';
import { copingState, graphCopingTarget, type CopingCell } from './copingMark';
import type { SchemaCopingMarks } from './SchemaGuideSheet';
import { GuideMarkContext } from './marks/GuideSectionMark';
import { useClientGuideMarks, type GuideMarkClient } from './marks/useClientGuideMarks';
import { useGuideMarking } from './marks/useGuideMarking';
import { CONCEPT_GUIDE_ASSIGN_EVENT, CONCEPT_GUIDE_JOURNAL_ENTRY_EVENT, CONCEPT_GUIDE_JOURNAL_OPEN_EVENT, CONCEPT_GUIDE_MARK_DONE_EVENT, CONCEPT_GUIDE_MODE_OPEN_EVENT, CONCEPT_GUIDE_SCHEMA_OPEN_EVENT, CONCEPT_GUIDE_TECHNIQUE_OPEN_EVENT } from '../../../../../shared/src/share/analytics';

/** События открытия листов; вид без события в нём не считается. */
export type GuideOpenTrack = Partial<Record<GuideTarget['kind'], () => void>>;
export const CONCEPT_TRACK: GuideOpenTrack = {
  mode: () => api.trackEvent(CONCEPT_GUIDE_MODE_OPEN_EVENT),
  schema: () => api.trackEvent(CONCEPT_GUIDE_SCHEMA_OPEN_EVENT),
  technique: () => api.trackEvent(CONCEPT_GUIDE_TECHNIQUE_OPEN_EVENT),
};

/** Переходы своего листа вызывающего (`extra`): те же, что у листа режима, плюс закрыть и соседняя фаза на том же месте. */
export type GuideExtraLinks = ConceptGuideActions & { onPlan?: PlanFn; onClose: () => void; onOpenPhase: (id: string) => void };

/**
 * Подсказки терапевту на сайте (#995): колбэки плашки «Обычно в методе»
 * (`actions` → ConceptGraph `guide`) и листы, которые они открывают (`sheets`
 * рисуются после схемы случая — и после её листа «Схема случая», на том же
 * слое). Лист, открытый из листа, ложится поверх него (useGuideStack),
 * «Назад» возвращает к прежнему. «Дать заданием» отдаёт пункт
 * наверх готовым шаблоном листа «Новое задание» (guideAssignPreset) — с
 * режима и со схемы одинаково: лист назначения режим или схему снаружи не
 * принимает; без onAssign кнопки нет. `tasks` — задания клиента для строк
 * «давали …»; `graph` — связи схемы случая и их правка: отметки «Делали
 * сегодня» (guideJournal), без него кнопки отметки нет. `onOpenJournal` —
 * «журнал →» за «делали …» (вкладка «Задания», блок «На сессиях»): сначала
 * закрываются листы — goBack нижнего открытого снимает и всё, что над ним
 * (`under` — лист «Схема случая» под листами подсказок), — затем переход;
 * без него ссылки нет. `openMark` — строка журнала техник: лист техники с
 * разделом и днём отметки; `anyOpen` — открыт ли какой-то лист. События — concept_guide_*
 * (src/analytics/concept-events.constants.ts), без меты; «Справочник»
 * передаёт свои (`track`), чтобы открытия не смешивались. `plan` — кнопки «В план» у рубрик листа и плашки, лист
 * выбора частей поверх: с `clientId` — в план этого клиента, без — терапевт выбирает клиентов.
 */
export function useConceptGuide({ onAssign, tasks, graph, track = CONCEPT_TRACK, onOpenJournal, under, plan, pickClient, client, extra }: {
  onAssign?: (preset: AssignPreset) => void;
  tasks?: readonly GuideTask[];
  graph?: GuideGraph;
  track?: GuideOpenTrack;
  onOpenJournal?: () => void;
  under?: RefObject<SheetBack | null>;
  plan?: { clientId?: string; onAdded?: () => void };
  /** «Про клиента» на копингах без карточки («Справочник»): лист выбора клиента. */
  pickClient?: boolean;
  /** «Про клиента» (#1484): справочник из карточки — отметки этого клиента; без него — выбор клиента. */
  client?: GuideMarkClient;
  /** Листы, которых нет в схеме случая (запрос, потребность, фаза, «Для терапевта»); нет — и переходов к ним на листах нет. */
  extra?: (entry: GuideEntry, on: GuideExtraLinks) => ReactNode;
} = {}) {
  const { stack, start, push, close, replace } = useGuideStack();
  const [cell, setCell] = useState<CopingCell | null>(null);
  const clientName = graph?.clientName;
  // «Про клиента» на стиле копинга (#1484): из карточки — сразу её клиент, из «Справочника» — выбор.
  const copingFor = clientName || pickClient ? (schemaId: string): SchemaCopingMarks => ({
    onMark: (style) => setCell({ schemaId, style }),
    clientName,
    marked: graph && ((style) => copingState(graph.source.schemaLinks, { schemaId, style }).marked),
  }) : undefined;
  const { planFrom, setDraft, sheet: planSheet } = usePlanDraft(plan);
  const marks = useClientGuideMarks(client);
  const marking = useGuideMarking(marks);
  const leaveThen = (then: () => void) => {
    const back = under?.current ?? stack[0]?.back.current;
    if (back) back(then);
    else then();
  };
  // Одни и те же переходы: снаружи — стопка заново, с открытого листа — поверх него.
  const actionsBy = (put: (target: GuideTarget) => boolean): ConceptGuideActions => {
    const open = (target: GuideTarget) => { if (put(target)) track[target.kind]?.(); };
    return {
      onOpenMode: (id) => open({ kind: 'mode', id }),
      onOpenSchema: (id) => open({ kind: 'schema', id }),
      onOpenTechnique: (id, from) => open({ kind: 'technique', id, from }),
      onOpenConcern: extra && ((id) => open({ kind: 'concern', id })),
      onOpenNote: extra && ((id) => open({ kind: 'note', id })),
      onAssign: onAssign && ((item: BetweenSessionsItem) => {
        api.trackEvent(CONCEPT_GUIDE_ASSIGN_EVENT);
        onAssign(guideAssignPreset(item));
      }),
      onPlanSession: plan && ((t, from) => planFrom?.(sessionSeed(t), from)),
      onPlanBetween: plan && ((b, from) => planFrom?.(betweenRubricSeed(b), from)),
      tasks,
      onOpenJournal: onOpenJournal && (() => {
        api.trackEvent(CONCEPT_GUIDE_JOURNAL_OPEN_EVENT);
        leaveThen(onOpenJournal);
      }),
    };
  };
  const actions = actionsBy(start), inner = actionsBy(push);
  const open = (target: GuideTarget) => { start(target); track[target.kind]?.(); };
  const journal = graph && guideJournal(graph, () => api.trackEvent(CONCEPT_GUIDE_MARK_DONE_EVENT));
  const sheets = (
    <>
      <GuideMarkContext.Provider value={marking.ctx}>
        <GuideTextsPreload />
        {stack.map((entry, i) => (
          <GuideNestedContext.Provider key={entry.key} value={i > 0}><GuideBackContext.Provider value={entry.back}>
            {entry.kind === 'mode' || entry.kind === 'schema' || entry.kind === 'technique' ? (
              <ConceptGuideEntry
                entry={entry} actions={inner} journal={journal} onPlan={planFrom} copingFor={copingFor}
                onPlanTechnique={plan && ((t) => setDraft(techniqueDraft(t)))} onClose={() => close(entry.key)}
              />
            ) : extra?.(entry, { ...inner, onPlan: planFrom, onClose: () => close(entry.key), onOpenPhase: (id) => { track.phase?.(); replace(entry.key, id); } })}
          </GuideBackContext.Provider></GuideNestedContext.Provider>
        ))}
      </GuideMarkContext.Provider>
      {planSheet}
      {marking.node}
      {cell && copingFor && (
        <CopingMarkSheet cell={cell} fixed={graph && clientName ? graphCopingTarget(graph, clientName, cell) : undefined} onClose={() => setCell(null)} />
      )}
    </>
  );
  // id отметки — строка из данных; техники нет в библиотеке — лист не откроется (techniqueGuide → null).
  const openMark = ({ techniqueId, from, day }: TechniqueJournalEntry) => {
    api.trackEvent(CONCEPT_GUIDE_JOURNAL_ENTRY_EVENT);
    start({ kind: 'technique', id: techniqueId, from, day });
  };
  const anyOpen = stack.length > 0; // журнал держит листы, пока открыт лист снятой отметки
  return { actions, open, top: stack[stack.length - 1]?.key, sheets, planFrom, openMark, anyOpen, marks, marking, markCoping: copingFor && ((c: CopingCell) => setCell(c)) };
}
