import { useMemo, useState } from 'react';
import '../../../styles/therapist-tabs.css';
import '../../../styles/therapist-path.css';
import '../../../styles/therapist-plan-session.css';
import type { TherapyClientSummary } from '../../../api';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { buildPathTemplates } from '../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { sheetClock } from './session/sheetClock';
import { useTr } from '../../../utils/addressForm';
import { HistoryConfirmDialog } from '../../HistoryConfirmDialog';
import { PaperAlert } from '../../paper/PaperAlert';
import { TaskCreateSheet } from '../../TaskCreateSheet';
import type { ClientDetail } from '../clientSheetTypes';
import type { ReferenceItem } from '../../../sections/guide/guideReferenceModel';
import { useReferenceSheets } from '../../../sections/guide/useReferenceSheets';
import { CONCEPT_TRACK } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import { DetailGuideScope } from '../guide/GuideClientScope';
import { usePlanItems } from './usePlanItems'; import { usePlanWork } from './usePlanWork'; import { usePlanItemFocus } from './usePlanItemFocus';
import { PlanSkeleton } from './PlanSkeleton'; import { PlanGuide } from './PlanGuide'; import { PlanSide } from './PlanSide';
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
  const plan = usePlanItems(selectedClient.urlCode);
  const path = usePath(selectedClient.urlCode);
  const work = usePlanWork(selectedClient.urlCode);
  const texts = useGuide();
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
  // Сбой пути и пунктов — одна плашка; «Повторить» перечитывает только то, что не пришло.
  const failedWhat = path.failed && plan.failed ? 'путь и план' : path.failed ? 'путь' : 'план';
  const retryLoad = () => { if (path.failed) path.reload(); if (plan.failed) plan.reload(); };
  const buildButton = (
    <button type="button" className="ds-btn ps-build" disabled={path.busy} aria-busy={path.busy || undefined} onClick={() => void build()}>Собрать путь</button>
  );

  return (
    <DetailGuideScope detail={detail}>
    <div className="ds-page tk-tab tk-col">
      <div className="tcp-blank-col pl-stack">
        {(path.failed || plan.failed) && (
          <PaperAlert
            sign="cluster" onRetry={retryLoad}
            title={tr(`Не удалось загрузить ${failedWhat}. Проверь соединение и повтори`, `Не удалось загрузить ${failedWhat}. Проверьте соединение и повторите`)}
          />
        )}
        {plan.failed ? null : loading ? <PlanSkeleton /> : path.path === null && items.length === 0 ? (
          <>
            <PlanStart busy={path.busy || plan.busyId !== null} onBuild={() => void build()} onAdd={(text) => plan.addToPhase(null, 'custom', text, 'active')} />
            {path.error && <div className="tb-error" role="alert">{path.error}</div>}
          </>
        ) : (
          <PlanBoard
            client={selectedClient} path={path} current={current} items={items} deps={deps} templates={templates} clock={clock} work={work}
            inTherapy={detail.notes.length > 0 || !!selectedClient.therapyStartDate}
            lead={path.path === null ? buildButton : undefined}
          />
        )}
        {plan.error && !confirmDelete && <div className="tb-error" role="alert">{plan.error}</div>}
        {ready && !loading && (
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
