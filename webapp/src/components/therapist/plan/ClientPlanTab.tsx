import { useState } from 'react';
import '../../../styles/therapist-tabs.css';
import '../../../styles/therapist-path.css';
import '../../../styles/therapist-blank.css';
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
import { guideMarkClient } from '../guide/marks/useClientGuideMarks'; import { isVirtualClient } from '../clientSheetHelpers';
import { useLayoutFromUrl } from './planLayoutParam'; import { PlanGoals } from './PlanGoals'; import { PlanChannels } from './PlanChannels';
import type { PlanLayout } from './PlanLayoutSwitch'; import { PlanStatusLine } from './PlanStatusLine';
import { makeRenderPlanRow } from './planRows';
import type { PlanSourceLink } from './planSource';
import { usePlanItems } from './usePlanItems'; import { usePlanWork } from './usePlanWork';
import { PlanSkeleton } from './PlanSkeleton'; import { isEmptyPlan } from './planModel';
import { PlanGuide } from './PlanGuide';
import { DetailGuideScope } from '../guide/GuideClientScope';
import { PathLayout } from './path/PathLayout'; import { PathDraftEntry } from './path/PathDraftEntry'; import { PathCreateFlow } from './path/PathCreateFlow';
import { usePath } from './path/usePath'; import { PlanSide } from './PlanSide'; import { usePlanItemFocus } from './usePlanItemFocus';
import { PathPrint } from './path/PathPrint'; import { PathSaveTemplate } from './path/PathSaveTemplate';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
  onOpenSession?: (noteId: number) => void;
}

/**
 * Вкладка «План работы» в языке «Бланка случая»: строка статуса, разделы друг под другом — пункты по рубрикам или по фазам пути (#1522; есть путь — по фазам),
 * «Подсказки», цель терапии (поле концептуализации), «Что делали на сессиях». Пункт со ссылкой на статью открывает её тем же листом, что схема случая
 * (useReferenceSheets); «Дать заданием» — лист «Новое задание» с текстом пункта, задание запоминается в пункте. Монтируется с ключом клиента.
 */
export function ClientPlanTab({ selectedClient, detail, onOpenSession }: Props) {
  const tr = useTr();
  const plan = usePlanItems(selectedClient.urlCode);
  const path = usePath(selectedClient.urlCode);
  const work = usePlanWork(selectedClient.urlCode);
  const texts = useGuide();
  const guide = useReferenceSheets(texts ?? null, tr, guideMarkClient(selectedClient), { track: CONCEPT_TRACK, onAdded: plan.reload });
  const [layout, setLayout] = useState<PlanLayout | null>(useLayoutFromUrl());
  const [assignItem, setAssignItem] = useState<PlanItem | null>(null); const [confirmDelete, setConfirmDelete] = useState<PlanItem | null>(null);
  const [removingPath, setRemovingPath] = useState(false); const [buildingPath, setBuildingPath] = useState(false);
  const { items } = plan; const focusId = usePlanItemFocus(items);

  // Источник пункта — те же листы, что в «Справочнике»; лист находит запись по kind+id, имя строки ему не нужно
  const openSource = (open: NonNullable<PlanSourceLink['open']>) => guide.open({ ...open, name: '' } as ReferenceItem);
  const renderRow = makeRenderPlanRow({ plan, texts, tr, openSource, onAssign: setAssignItem, onDelete: setConfirmDelete, work, onOpenSession, focusId });
  // Раскладку выбирают руками; до выбора и на пустом плане — по фазам, если путь есть. Ждём путь, чтобы раскладка не прыгала.
  const shown: PlanLayout = (items && isEmptyPlan(items) && path.path ? null : layout) ?? (path.path ? 'phases' : 'channels');
  const ready = items !== null && !plan.failed;
  const openConcept = () => detail.setClientTab('concept');

  return (
    <DetailGuideScope detail={detail}>
    <div className="ds-page tk-tab">
      {ready && (
        <PlanStatusLine
          layout={isEmptyPlan(items) ? null : { value: shown, onChange: setLayout }}
          path={shown === 'phases' ? path : null} offline={isVirtualClient(selectedClient)} onPathRemoved={plan.reload} onRemoveOpen={setRemovingPath}
          print={path.path && <><PathPrint client={selectedClient} path={path.path} items={items} work={work} /><PathSaveTemplate clientId={selectedClient.urlCode} path={path.path} /></>}
        />
      )}
      <div className="tcp-blank-col pl-stack">
        {plan.failed ? (
          <div className="pl-fail" role="alert">
            <span className="tb-error">План не загрузился.</span>
            <button type="button" className="ds-btn ds-btn--sm ds-btn--secondary" onClick={plan.reload}>Повторить</button>
          </div>
        ) : items === null || (path.path === undefined && !path.failed && layout === null) ? <PlanSkeleton /> : (
          shown === 'phases'
            ? <PathLayout path={path} plan={plan} items={items} renderRow={renderRow} quietError={removingPath} />
            // выбор раскладки сброшен: собранный путь откроется сам
            : <PlanChannels items={items} plan={plan} renderRow={renderRow} onBuildPath={path.path === null ? () => { path.clearError(); setLayout(null); setBuildingPath(true); } : null} />
        )}
        {plan.error && !confirmDelete && <div className="tb-error" role="alert">{plan.error}</div>}
        {ready && (
          <PlanGuide
            client={guideMarkClient(selectedClient)} items={items} openSource={openSource} onOpenConcept={openConcept} onChanged={plan.reload}
            extra={shown === 'phases' && path.path ? (
              <PathDraftEntry
                path={path.path} items={items}
                draft={{ clientId: selectedClient.urlCode, modeIds: detail.activeModeIds, schemaIds: detail.activeSchemaIds, onOpen: openSource, onOpenConcept: openConcept, onAdded: plan.reload }}
              />
            ) : undefined}
          />
        )}
        <div className="tcp-blank tcp-blank--lead">
          <PlanGoals detail={detail} />
          {items !== null && <PlanSide items={items} work={work} onOpenSession={onOpenSession} />}
        </div>
      </div>
      {guide.sheets}
      {buildingPath && <PathCreateFlow path={path} onClose={() => setBuildingPath(false)} />}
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
