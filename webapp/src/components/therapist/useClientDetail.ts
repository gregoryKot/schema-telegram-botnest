import { useRef, useState } from 'react';
import { describeFailure } from '../../../../shared/src/api/describeFailure';
import { api, reportClientError, type TherapyClientSummary, type UserTask, type ClientData, type UserId } from '../../api';
import { useNoteComposer } from '../../../../shared/src/therapy/useNoteComposer';
import { noteSenders } from './createNoteWithTechniques';
import { useSessionAliasEditing } from '../../../../shared/src/therapy/useSessionAliasEditing';
import { sameId } from '../../../../shared/src/utils/sameId';
import { useYsqRequest } from '../../../../shared/src/therapy/useYsqRequest';
import { useConceptExport } from '../../../../shared/src/therapy/useConceptExport';
import { reloadClientTasks } from '../../../../shared/src/therapy/reloadClientTasks';
import { useConceptAutosave } from './useConceptAutosave'; import { loadClientPlan, NO_PLAN, useClientPlan } from './useClientPlan';
import type { ClientTab } from './clientSheetTypes'; import { forgetShapes } from './shapeMemory';
interface Params {
  onOpenClient?: (code: string) => void;
  switchView: (v: 'list' | 'client') => void;
  setClients: React.Dispatch<React.SetStateAction<TherapyClientSummary[]>>;
}

// Класс «состояние одного клиента протекает в другого» (инцидент 2026-10-26,
// docs/INCIDENTS.md): каждый черновик ввода сбрасывается в openClient, а
// ответ сохранения, пришедший после смены клиента, state карточки не трогает
// (isOpen). Всё, что хук отдаёт с сеттером, проверяет useClientDetail.switch.test.ts.
export function useClientDetail({ onOpenClient, switchView, setClients }: Params) {
  const openClientIdRef = useRef<string | null>(null);
  const isOpen = (id: UserId) => sameId(openClientIdRef.current, id);

  // Selected client + all its data
  const [selectedClient, setSelectedClient] = useState<TherapyClientSummary | null>(null);
  const [clientSchemaNotesData, setClientSchemaNotesData] = useState<Array<{
    schemaId: string; triggers: string; feelings: string; thoughts: string;
    origins: string; reality: string; healthyView: string; behavior: string; updatedAt?: string;
  }>>([]);
  const [clientModeNotesData, setClientModeNotesData] = useState<Array<{
    modeId: string; triggers: string; feelings: string; thoughts: string;
    needs: string; behavior: string; origins: string; healthyView: string;
    modeFunction: string; needsMet: string; updatedAt?: string;
  }>>([]);
  const [clientTasks, setClientTasks] = useState<UserTask[]>([]);
  const notes = useNoteComposer(openClientIdRef, noteSenders());
  const conceptSave = useConceptAutosave(openClientIdRef); const { plan: clientPlan, setPlan, refreshPlan, keepPlanItems } = useClientPlan(isOpen);
  const { concept, localConcept, activeSchemaIds, activeModeIds } = conceptSave;
  const [clientData, setClientData] = useState<ClientData | null>(null);
  const [clientHistory, setClientHistory] = useState<{ date: string; index: number | null; ratings: Record<string, number> }[]>([]);
  const [clientDiary, setClientDiary] = useState<{ type: 'schema' | 'mode' | 'gratitude'; date: string; schemaIds?: string[]; modeId?: string; excerpt: string }[]>([]);
  const [expandedSnapshot, setExpandedSnapshot] = useState<number | null>(null);

  const [showAssign, setShowAssign] = useState(false);
  // Даты сессий и имя — общий хук обоих фронтов (shared/src/therapy/useSessionAliasEditing.ts)
  const sa = useSessionAliasEditing({
    selectedClient, setSelectedClient, setClients, openClientIdRef,
    send: api, sessionError: { text: 'Не удалось сохранить дату' },
  });

  // YSQ / Export
  const { ysqRequested, ysqError, resetYsq, handleRequestYsq } = useYsqRequest(
    selectedClient?.urlCode, (id) => api.requestYsq(id), clientData?.ysqRequestPending);
  // Экспорт концепта — общий с мини-аппом (shared/src/therapy/useConceptExport.ts).
  const { exportCopied, exportEmpty, handleExport } = useConceptExport(
    { client: selectedClient, concept, localConcept, activeSchemaIds, activeModeIds },
    (message, error) => reportClientError({ message: `client detail ${message}`, section: 'therapist.clientDetail', error }),
  );

  // Delete — Ж4 (аудит 2026-08): нативный confirm() заменён на ConfirmDialog
  // (рендерится в ClientHeader); confirmingDelete переключает его видимость.
  const [deleteLoading, setDeleteLoading] = useState(false); const [deleteError, setDeleteError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // UI
  const [tabLoading, setTabLoading] = useState(false); const [loadFailed, setLoadFailed] = useState(false); // сбой ≠ «данных нет»: экран «Повторить» (концептуализация — сама)
  const [clientTab, setTab] = useState<ClientTab>('overview'); const setClientTab = (tab: ClientTab) => { if (tab === 'overview' && clientTab !== tab && selectedClient) void refreshPlan(selectedClient.urlCode); setTab(tab); };
  const [memoOpenedFor, setMemoOpenedFor] = useState<string | null>(null); // «О клиенте» раскрыта: общее для шапки и «Обзора» (useMemoOpen)

  // ── Derived ────────────────────────────────────────────────────────────────────
  const ysqSchemaIds = clientData?.ysqActiveSchemaIds ?? [];
  const selfSchemaIds = clientData?.mySchemaIds ?? [];

  // ── Open client (tab — с какой вкладки: задание с доски открывает «Задания») ──
  async function openClient(client: TherapyClientSummary, tab: ClientTab = 'overview') {
    const clientId = client.urlCode;
    conceptSave.resetForClient(); // ожидающая правка уходит ПРЕЖНЕМУ клиенту, с его данными
    openClientIdRef.current = clientId;

    setSelectedClient(client);
    setClientSchemaNotesData([]);
    setClientModeNotesData([]);
    setClientTasks([]);
    notes.resetNotes(); // черновик заметки (текст, дата) — только своему клиенту
    setShowAssign(false);
    setMemoOpenedFor(null);
    setClientData(null);
    setClientHistory([]);
    setClientDiary([]); setPlan(NO_PLAN);
    setExpandedSnapshot(null);
    resetYsq();
    sa.resetSessionAlias(client);
    setDeleteError(''); setTab(tab); setLoadFailed(false);
    setTabLoading(true);
    onOpenClient?.(clientId);
    switchView('client');
    // Ловим каждый источник отдельно (тест «не роняя остальные»); фолбэк [] неотличим от «данных нет» — копим упавшие, шлём одним отчётом.
    const failed: string[] = []; const causes: string[] = [];
    const fail = (what: string, e: unknown) => { failed.push(what); causes.push(`${what} ${describeFailure(e)}`); };
    const [tasks, fetchedNotes, fetchedConcept, fetchedData, sn, mn, hist, diary, plan] = await Promise.all([
      api.getTherapyTasksForClient(clientId).catch((e: unknown) => { fail('задачи', e); return []; }),
      api.getTherapistNotes(clientId).catch((e: unknown) => { fail('заметки', e); return null; }),
      api.getConceptualization(clientId).catch((e: unknown) => { fail('концептуализация', e); return null; }),
      api.getTherapyClientData(clientId).catch((e: unknown) => { fail('данные клиента', e); return null; }),
      api.getClientSchemaNotes(clientId).catch((e: unknown) => { fail('карточки схем', e); return []; }),
      api.getClientModeNotes(clientId).catch((e: unknown) => { fail('карточки режимов', e); return []; }),
      api.getTherapyClientHistory(clientId).catch((e: unknown) => { fail('история', e); return []; }),
      api.getClientDiary(clientId).catch((e: unknown) => { fail('дневник', e); return []; }), loadClientPlan(clientId),
    ]); if (failed.length) reportClientError({ message: 'client detail partial load fail', section: 'therapist.clientDetail', cause: causes.join(', ') });

    if (!sameId(openClientIdRef.current, clientId)) return;

    setTabLoading(false);
    setLoadFailed(failed.some((f) => f !== 'концептуализация'));
    setClientTasks(tasks);
    if (fetchedNotes) notes.setNotesPage(fetchedNotes); else notes.resetNotesPage();
    conceptSave.loadConcept(fetchedConcept, failed.includes('концептуализация')); // сбой ≠ пусто: правки закрыты
    setClientData(fetchedData);
    setClientSchemaNotesData(sn);
    setClientModeNotesData(mn);
    setClientHistory(hist);
    setClientDiary(diary); setPlan(plan);
  }

  // ── Delete ─────────────────────────────────────────────────────────────────────
  function requestDeleteClient() {
    if (!selectedClient) return;
    setConfirmingDelete(true);
  }

  function cancelDeleteClient() { setConfirmingDelete(false); }

  async function deleteClient() {
    if (!selectedClient) return;
    setConfirmingDelete(false);
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await api.removeClient(selectedClient.urlCode);
      setClients(prev => prev.filter(c => !sameId(c.urlCode, selectedClient.urlCode))); forgetShapes(selectedClient.urlCode);
      // Удалённый — тот, что открыт: сбрасываем выбранного, иначе «Назад» в
      // браузере возвращал на /cabinet/<id> полную карточку удалённого (QA 2026-10-26).
      if (isOpen(selectedClient.urlCode)) { openClientIdRef.current = null; setSelectedClient(null); switchView('list'); }
    } catch { setDeleteError('Не удалось удалить клиента'); } finally { setDeleteLoading(false); }
  }

  // ── Задание назначено (TaskCreateSheet) — перечитать задания ЭТОГО клиента ──
  function onTaskAssigned() {
    setShowAssign(false);
    if (selectedClient) reloadClientTasks(selectedClient.urlCode, isOpen, api.getTherapyTasksForClient, setClientTasks);
  }

  return {
    openClientIdRef,
    // State
    selectedClient, setSelectedClient,
    clientSchemaNotesData, clientModeNotesData,
    clientTasks, setClientTasks,
    notes: notes.notesPage.notes, notesPage: notes.notesPage, noteError: notes.noteError,
    concept, conceptLoad: conceptSave.load, reloadConcept: conceptSave.reloadConcept, clientData, clientHistory, clientDiary, clientPlan, keepPlanItems,
    localConcept, conceptError: conceptSave.conceptError, expandedSnapshot, setExpandedSnapshot,
    saveStatus: conceptSave.saveStatus, savedAt: conceptSave.savedAt, retrySave: conceptSave.retrySave,
    newNoteText: notes.newNoteText, setNewNoteText: notes.setNewNoteText,
    newNoteDate: notes.newNoteDate, setNewNoteDate: notes.setNewNoteDate,
    newNoteWork: notes.newNoteWork, setNewNoteWork: notes.setNewNoteWork, newNoteDonePlanIds: notes.newNoteDonePlanIds, setNewNoteDonePlanIds: notes.setNewNoteDonePlanIds,
    noteSaving: notes.noteSaving, showAssign, setShowAssign,
    editingStartDate: sa.editingStartDate, setEditingStartDate: sa.setEditingStartDate,
    localStartDate: sa.localStartDate, setLocalStartDate: sa.setLocalStartDate,
    editingNextSession: sa.editingNextSession, setEditingNextSession: sa.setEditingNextSession,
    localNextSession: sa.localNextSession, setLocalNextSession: sa.setLocalNextSession,
    sessionInfoSaving: sa.sessionInfoSaving, sessionInfoError: sa.sessionInfoError,
    renamingAlias: sa.renamingAlias, setRenamingAlias: sa.setRenamingAlias,
    aliasInput: sa.aliasInput, setAliasInput: sa.setAliasInput,
    aliasSaving: sa.aliasSaving, aliasError: sa.aliasError,
    ysqRequested, ysqError,
    exportCopied, exportEmpty,
    deleteLoading, deleteError, confirmingDelete,
    tabLoading, loadFailed, clientTab, memoOpenedFor, setMemoOpenedFor,
    retryLoad: () => { if (selectedClient) void openClient(selectedClient, clientTab); }, setClientTab,
    // Derived
    activeSchemaIds, activeModeIds, activeConcernIds: conceptSave.activeConcernIds, ysqSchemaIds, selfSchemaIds,
    // Handlers
    openClient, deleteClient, requestDeleteClient, cancelDeleteClient,
    addNote: notes.addNote, removeNote: notes.removeNote, onTaskAssigned,
    patchConcept: conceptSave.patchConcept, restoreConcept: conceptSave.restoreConcept,
    toggleSchemaId: conceptSave.toggleSchemaId, toggleModeId: conceptSave.toggleModeId, toggleConcernId: conceptSave.toggleConcernId,
    saveAlias: sa.saveAlias, saveSessionInfo: sa.saveSessionInfo,
    handleRequestYsq, handleExport,
  };
}
