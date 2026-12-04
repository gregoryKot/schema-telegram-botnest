import { useState } from 'react';
import '../../../styles/therapist-tabs.css';
import '../../../styles/therapist-path.css';
import type { TherapyClientSummary } from '../../../api';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { useTr } from '../../../utils/addressForm';
import { HistoryConfirmDialog } from '../../HistoryConfirmDialog';
import { TaskCreateSheet } from '../../TaskCreateSheet';
import type { ClientDetail } from '../clientSheetTypes';
import type { ReferenceItem } from '../../../sections/guide/guideReferenceModel';
import { useReferenceSheets } from '../../../sections/guide/useReferenceSheets';
import { CONCEPT_TRACK } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import { useLayoutFromUrl } from './planLayoutParam'; import { PlanGoals } from './PlanGoals'; import { PlanChannels } from './PlanChannels';
import type { PlanLayout } from './PlanLayoutSwitch'; import { PlanStatusLine } from './PlanStatusLine';
import { makeRenderPlanRow } from './planRows';
import type { PlanSourceLink } from './planSource';
import { usePlanItems } from './usePlanItems'; import { usePlanWork } from './usePlanWork';
import { PlanSkeleton } from './PlanSkeleton'; import { isEmptyPlan } from './planModel';
import { PlanGuide } from './PlanGuide';
import { DetailGuideScope } from '../guide/GuideClientScope';
import { PathLayout } from './path/PathLayout'; import { PathDraftEntry } from './path/PathDraftEntry';
import { usePath } from './path/usePath'; import { PlanSide } from './PlanSide';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
  /** Задание создано из пункта — доска «Задания» перечитывается. */
  onTasksChanged?: () => void;
  onOpenSession?: (noteId: number) => void;
}

/**
 * Вкладка «План работы» карточки клиента (#1337): тихая строка статуса, слева пункты, справа цель терапии (поле концептуализации) и советы справочника; пункты —
 * по рубрикам справочника или по фазам пути клиента (#1522); есть путь — по умолчанию по фазам. Пункт со ссылкой на статью открывает её тем же листом, что схема случая
 * (useReferenceSheets — запись любого вида); «Дать заданием» — обычный лист «Новое задание» с текстом пункта, созданное задание
 * запоминается в пункте. Монтируется с ключом клиента: состояние плана — одного клиента.
 */
export function ClientPlanTab({ selectedClient, detail, onTasksChanged, onOpenSession }: Props) {
  const tr = useTr();
  const plan = usePlanItems(selectedClient.telegramId);
  const path = usePath(selectedClient.telegramId);
  const work = usePlanWork(selectedClient.telegramId);
  const texts = useGuide();
  const guide = useReferenceSheets(texts ?? null, tr, guideMarkClient(selectedClient), { track: CONCEPT_TRACK, onAdded: plan.reload });
  const [layout, setLayout] = useState<PlanLayout | null>(useLayoutFromUrl());
  const [assignItem, setAssignItem] = useState<PlanItem | null>(null); const [confirmDelete, setConfirmDelete] = useState<PlanItem | null>(null);
  const [removingPath, setRemovingPath] = useState(false);
  const { items } = plan;

  // Источник пункта — те же листы, что в «Справочнике»; лист находит запись по kind+id, имя строки ему не нужно
  const openSource = (open: NonNullable<PlanSourceLink['open']>) => guide.open({ ...open, name: '' } as ReferenceItem);
  const renderRow = makeRenderPlanRow({ plan, texts, tr, openSource, onAssign: setAssignItem, onDelete: setConfirmDelete, work, onOpenSession });
  // Раскладку выбирают руками; до выбора — по фазам, если путь есть. Ждём путь, чтобы раскладка не прыгала.
  const shown: PlanLayout = layout ?? (path.path ? 'phases' : 'channels');

  return (
    <DetailGuideScope detail={detail}>
    <div className="ds-page pl-page">
      {items !== null && !plan.failed && (
        <PlanStatusLine
          layout={isEmptyPlan(items) ? null : { value: shown, onChange: setLayout }}
          path={shown === 'phases' ? path : null} onPathRemoved={plan.reload} onRemoveOpen={setRemovingPath}
        />
      )}
      <div className="pl-cols">
        <div className="pl-main">
          {plan.failed ? (
            <div className="pl-fail" role="alert">
              <span className="tb-error">План не загрузился.</span>
              <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={plan.reload}>Повторить</button>
            </div>
          ) : items === null || (path.path === undefined && !path.failed && layout === null) ? <PlanSkeleton /> : (
            shown === 'phases'
              ? <PathLayout path={path} plan={plan} items={items} renderRow={renderRow} quietError={removingPath} />
              : <PlanChannels items={items} plan={plan} renderRow={renderRow} />
          )}
          {plan.error && !confirmDelete && <div className="tb-error" role="alert">{plan.error}</div>}
        </div>
        <aside className="pl-side" aria-label="Цель и справочник">
          <PlanGoals detail={detail} />
          {items !== null && !plan.failed && (
            <div className="tcp-folds pl-side-folds">
              <PlanGuide client={guideMarkClient(selectedClient)} items={items} openSource={openSource} onOpenConcept={() => detail.setClientTab('concept')} onChanged={plan.reload} />
              {shown === 'phases' && path.path && (
                <PathDraftEntry
                  path={path.path} items={items}
                  draft={{ clientId: selectedClient.telegramId, modeIds: detail.activeModeIds, schemaIds: detail.activeSchemaIds, onOpen: openSource, onOpenConcept: () => detail.setClientTab('concept'), onAdded: plan.reload }}
                />
              )}
            </div>
          )}
          {items !== null && <PlanSide items={items} work={work} onOpenSession={onOpenSession} />}
        </aside>
      </div>
      {guide.sheets}
      {assignItem && (
        <TaskCreateSheet
          clientId={selectedClient.telegramId} clientName={selectedClient.name ?? undefined}
          defaultType="custom" defaultText={assignItem.text}
          onCreated={(task) => { void plan.linkTask(assignItem.id, task.id); detail.onTaskAssigned(); onTasksChanged?.(); }}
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
