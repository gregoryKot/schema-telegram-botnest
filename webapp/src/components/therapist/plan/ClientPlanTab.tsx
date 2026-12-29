import { useEffect, useMemo, useState } from 'react';
import '../../../styles/therapist-tabs.css';
import '../../../styles/therapist-path.css';
import '../../../styles/therapist-plan-session.css';
import type { TherapyClientSummary } from '../../../api';
import { useWaitLimit } from '../../../hooks/useWaitLimit';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { buildPathTemplates } from '../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { sheetClock } from './session/sheetClock';
import { useTr } from '../../../utils/addressForm';
import { HistoryConfirmDialog } from '../../HistoryConfirmDialog';
import { TaskCreateSheet } from '../../TaskCreateSheet';
import type { ClientDetail } from '../clientSheetTypes';
import type { ReferenceItem } from '../../../sections/guide/guideReferenceModel';
import { useReferenceSheets } from '../../../sections/guide/useReferenceSheets';
import { CONCEPT_TRACK } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import { DetailGuideScope } from '../guide/GuideClientScope';
import { planSeed } from '../clientPath'; import { usePlanItems } from './usePlanItems'; import { usePlanWork } from './usePlanWork'; import { usePlanItemFocus } from './usePlanItemFocus';
import { PaperAlert } from '../../paper/PaperAlert';
import { PlanLoadFailed } from './PlanLoadFailed';
import { ClientTabSkeleton } from '../ClientTabSkeleton'; import { PlanGuide } from './PlanGuide'; import { PlanSide } from './PlanSide';
import type { PlanSourceLink } from './planSource';
import { PathDraftEntry } from './path/PathDraftEntry';
import { usePath } from './path/usePath'; import { useQuickBuild } from './path/useQuickBuild';
import { PlanBoard } from './session/PlanBoard'; import { PlanStart } from './session/PlanStart'; import { PlanGoalLine } from './session/PlanGoalLine';
import type { PlanDeps } from './session/planDeps';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
  onOpenSession?: (noteId: number) => void;
}

/**
 * Вкладка «План работы»: лента фаз пути, лист ближайшей сессии (пункты `active`), под ним фаза и критерии перехода,
 * внизу цель терапии и свёрнутые «Подсказки» и «Что делали на сессиях». Пункт со ссылкой на статью открывает её тем же
 * листом, что схема случая (useReferenceSheets). Монтируется с ключом клиента.
 */
export function ClientPlanTab({ selectedClient, detail, onOpenSession }: Props) {
  const tr = useTr();
  const [seed] = useState(() => planSeed(detail.clientPlan)); // план карточки: силуэта при переходе на вкладку нет
  const plan = usePlanItems(selectedClient.urlCode, seed?.items);
  const path = usePath(selectedClient.urlCode, seed?.path);
  const { keepPlanItems } = detail;
  useEffect(() => { if (plan.items) keepPlanItems(plan.items, path.path); }, [plan.items, path.path, keepPlanItems]); // «Обзор» и «Сессии» покажут то же
  const work = usePlanWork(selectedClient.urlCode);
  const texts = useGuide();
  const waitTexts = useWaitLimit(texts === undefined); // «Подсказки» — из справочника: ждём, чтобы не дописались позже
  const templates = useMemo(() => buildPathTemplates(tr), [tr]);
  const guide = useReferenceSheets(texts ?? null, tr, guideMarkClient(selectedClient), { track: CONCEPT_TRACK, onAdded: plan.reload });
  const [assignItem, setAssignItem] = useState<PlanItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PlanItem | null>(null);
  const { items } = plan;
  const focusId = usePlanItemFocus(items);
  const build = useQuickBuild(path, items ?? [], plan.reload);

  // Источник пункта — те же листы, что в «Справочнике»; лист находит запись по kind+id, имя строки ему не нужно
  const openSource = (open: NonNullable<PlanSourceLink['open']>) => guide.open({ ...open, name: '' } as ReferenceItem);
  const current = path.path ?? null;
  const deps: PlanDeps = {
    plan, texts, tr, openSource, onAssign: setAssignItem, onDelete: setConfirmDelete, focusId,
    phases: [...(current?.phases ?? [])].sort((a, b) => a.position - b.position).map((p) => ({ id: p.id, name: p.name })),
  };
  const clock = sheetClock(selectedClient, detail.notes);
  const ready = items !== null && !plan.failed;
  const loading = items === null || (path.path === undefined && !path.failed);
  const openConcept = () => detail.setClientTab('concept');
  const buildButton = (
    <button type="button" className="ds-btn ps-build" disabled={path.busy} aria-busy={path.busy || undefined} onClick={() => void build()}>Собрать путь</button>
  );

  if (!plan.failed && (loading || waitTexts)) return <ClientTabSkeleton tab="plan" />;
  return (
    <DetailGuideScope detail={detail}>
    <div className="ds-page tk-tab tk-col">
      <div className="tcp-blank-col pl-stack">
        <PlanLoadFailed path={path} plan={plan} />
        {plan.failed || items === null ? null : path.path === null && items.length === 0 ? (
          <>
            <PlanStart busy={path.busy || plan.busyId !== null} onBuild={() => void build()} onAdd={(text) => plan.addToPhase(null, 'custom', text, 'active')} />
            {path.error && <PaperAlert title={path.error} />}
          </>
        ) : (
          <PlanBoard
            client={selectedClient} path={path} current={current} items={items} deps={deps} templates={templates} clock={clock} work={work}
            inTherapy={detail.notes.length > 0 || !!selectedClient.therapyStartDate}
            lead={path.path === null ? buildButton : undefined}
          />
        )}
        {plan.error && !confirmDelete && <PaperAlert title={plan.error} />}
        {ready && (
          <div className="ps-foot">
            <PlanGoalLine detail={detail} />
            <PlanGuide
              client={guideMarkClient(selectedClient)} items={items} openSource={openSource} onOpenConcept={openConcept} onChanged={plan.reload}
              extra={current ? (
                <PathDraftEntry
                  path={current} items={items}
                  draft={{ clientId: selectedClient.urlCode, modeIds: detail.activeModeIds, schemaIds: detail.activeSchemaIds, onOpen: openSource, onOpenConcept: openConcept, onAdded: plan.reload }}
                />
              ) : undefined}
            />
            <PlanSide items={items} work={work} onOpenSession={onOpenSession} />
          </div>
        )}
      </div>
      {guide.sheets}
      {assignItem && (
        <TaskCreateSheet
          clientId={selectedClient.urlCode} clientOffline={selectedClient.offline} clientName={selectedClient.name ?? undefined}
          defaultType="custom" defaultText={assignItem.text}
          onCreated={(task) => { void plan.linkTask(assignItem.id, task.id); detail.onTaskAssigned(); }}
          onClose={() => setAssignItem(null)}
        />
      )}
      {confirmDelete && (
        <HistoryConfirmDialog
          title="Удалить пункт?"
          message={`«${confirmDelete.text}» пропадёт из плана. Вернуть его нельзя.${confirmDelete.taskId != null ? ' Выданное задание останется.' : ''}`}
          confirmLabel="Удалить" busyLabel="Удаляю…"
          busy={plan.busyId === confirmDelete.id} error={plan.error}
          run={() => plan.remove(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
    </DetailGuideScope>
  );
}
