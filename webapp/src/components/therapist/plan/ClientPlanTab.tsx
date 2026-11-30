import { useState } from 'react';
import '../../../styles/therapist-tabs.css';
import type { TherapyClientSummary } from '../../../api';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { useTr } from '../../../utils/addressForm';
import { HistoryConfirmDialog } from '../../HistoryConfirmDialog';
import { Skeleton } from '../../Skeleton';
import { TaskCreateSheet } from '../../TaskCreateSheet';
import type { ClientDetail } from '../clientSheetTypes';
import type { ReferenceItem } from '../../../sections/guide/guideReferenceModel';
import { useReferenceSheets } from '../../../sections/guide/useReferenceSheets';
import { CONCEPT_TRACK } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import { useLayoutFromUrl } from './planLayoutParam'; import { PlanGoals } from './PlanGoals'; import { PlanChannels } from './PlanChannels';
import { PlanLayoutSwitch, type PlanLayout } from './PlanLayoutSwitch';
import { makeRenderPlanRow } from './planRows';
import type { PlanSourceLink } from './planSource';
import { usePlanItems } from './usePlanItems'; import { usePlanWork } from './usePlanWork';
import { PathLayout } from './path/PathLayout';
import { usePath } from './path/usePath';
import { PathStartEdit } from './path/PathStartEdit';
import { PlanWorkAside } from './PlanWorkAside';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
  /** Задание создано из пункта — доска «Задания» перечитывается. */
  onTasksChanged?: () => void;
  onOpenSession?: (noteId: number) => void;
}

/** Силуэт плана: подпись рубрики и строки «текст — ярлык статуса» между линиями. */
function PlanSkeleton() {
  return (
    <div className="pl-group" aria-hidden>
      <Skeleton width={110} height={11} />
      <div className="pl-list">
        {[72, 58, 64].map((w) => <div key={w} className="pl-item"><Skeleton width={`${w}%`} height={16} /><Skeleton width={84} height={24} /></div>)}
      </div>
    </div>
  );
}

/**
 * Вкладка «План работы» карточки клиента (#1337): сверху цель терапии (поле концептуализации), ниже пункты —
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
  const { items } = plan;

  // Источник пункта — те же листы, что в «Справочнике»; лист находит запись по kind+id, имя строки ему не нужно
  const openSource = (open: NonNullable<PlanSourceLink['open']>) => guide.open({ ...open, name: '' } as ReferenceItem);
  const renderRow = makeRenderPlanRow({ plan, texts, tr, openSource, onAssign: setAssignItem, onDelete: setConfirmDelete, work, onOpenSession });
  // Раскладку выбирают руками; до выбора — по фазам, если путь есть. Ждём путь, чтобы раскладка не прыгала.
  const shown: PlanLayout = layout ?? (path.path ? 'phases' : 'channels');
  const bar = <PlanLayoutSwitch value={shown} onChange={setLayout} />;

  return (
    <div className="ds-page pl-page">
      <PlanGoals detail={detail} />

      {plan.failed ? (
        <div className="pl-fail" role="alert">
          <span className="tb-error">План не загрузился.</span>
          <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={plan.reload}>Повторить</button>
        </div>
      ) : items === null || (path.path === undefined && !path.failed && layout === null) ? <PlanSkeleton /> : (
        <div className="pl-cols">
          <div className="pl-main">
            {shown === 'phases'
              ? <PathLayout bar={bar} path={path} plan={plan} items={items} renderRow={renderRow} draft={{ clientId: selectedClient.telegramId, modeIds: detail.activeModeIds, schemaIds: detail.activeSchemaIds, onOpen: openSource, onOpenConcept: () => detail.setClientTab('concept'), onAdded: plan.reload }} />
              : <><div className="pl-bar">{bar}</div><PlanChannels items={items} plan={plan} renderRow={renderRow} /></>}
            {plan.error && !confirmDelete && <div className="tb-error" role="alert">{plan.error}</div>}
          </div>
          <PlanWorkAside
            items={items} work={work} onOpenSession={onOpenSession}
            start={path.path && <PathStartEdit startDate={path.path.startDate} busy={path.busy} onSave={path.setStartDate} />}
          />
        </div>
      )}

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
  );
}
