import { useRef, useState } from 'react';
import { api, reportClientError, type ClientConceptualization, type UserId } from '../../api';
import { saveConceptPatch, type ConceptSaveHost } from './conceptSaveRequests';
import { conceptOverLimitField, conceptOverLimitText } from '../../../../shared/src/therapy/conceptOverLimit';
import { createOwnSaves, isAnswer } from './conceptOwnSaves';
import { usePendingSave } from '../../../../shared/src/utils/usePendingSave';
import { saveFailureText, type SaveStatus } from '../../../../shared/src/therapy/SaveStatusLine';
import { sameId } from '../../../../shared/src/utils/sameId';
import { useTr } from '../../utils/addressForm';
import { useConceptAppended } from '../modeMap/conceptAppendedEvent';
import { mergeAppended } from './conceptAppendMerge';
import { CONCEPT_SAVE_RETRY_EVENT } from '../../../../shared/src/share/analytics';

type LocalConcept = Partial<ClientConceptualization>;
const SECTION = 'therapist.clientDetail';

// Концептуализация открытого клиента: локальные правки и автосохранение через 700 мс (вынесено из
// useClientDetail.ts, правило №10). Инцидент 2026-10-26 (docs/INCIDENTS.md): таймер брал id клиента из замыкания,
// а тело — из рефа следующего клиента; теперь id и тело запоминаются вместе (shared usePendingSave): при смене
// клиента правка уходит прежнему с ЕГО данными, при уходе со страницы — keepalive-досылкой, поздний ответ чужую
// карточку не трогает. Статус — для `SaveStatusLine` (#879): «✓ Сохранено в ЧЧ:ММ» не гаснет до следующей правки,
// отказ — 'error' с «Повторить» (`retrySave`); `conceptError` — причина отказа (поле длиннее предела, сеть, сервер).
// Уходит только изменённое против последнего ответа сервера (`baseRef`) с его версией (shared conceptPatch.ts):
// полное тело упиралось в потолок 256 КБ, а холст в другом окне стирался полями. 409 — строку изменили:
// перечитать и наложить свои правки на свежую версию (`rebaseConcept`), повторить — без потери правки.
export function useConceptAutosave(openClientIdRef: { readonly current: string | null }) {
  const tr = useTr();
  const [concept, setConcept] = useState<ClientConceptualization | null>(null);
  const baseRef = useRef<ClientConceptualization | null>(null); // зеркало concept: от него считается патч
  const [localConcept, setLocalConcept] = useState<LocalConcept>({});
  // Зеркало localConcept, обновляемое синхронно: правка за правкой до
  // рендера собирает тело из последней версии, а не из state рендера.
  const localRef = useRef<LocalConcept>({});
  // «Восстановить»: ближайшая отправка несёт restore (мимо окна склейки) и savedAt снимка для сверки сервером.
  const restoreFor = useRef<UserId | null>(null);
  const restoreSavedAt = useRef<string | undefined>(undefined);
  const [ownSaves] = useState(createOwnSaves);
  const [conceptError, setConceptError] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [savedAt, setSavedAt] = useState<Date | null>(null); // момент последнего удачного сохранения
  // Загрузка упала — правки закрыты: тело сохранения несёт ВСЕ поля, и правка поверх пустых затёрла бы
  // сохранённое (docs/open/therapy.md, класс «сбой ≠ пусто»). `reloadConcept` — «Повторить».
  const [load, setLoad] = useState({ failed: false, reloading: false });
  const isOpen = (id: UserId) => sameId(openClientIdRef.current, id);

  function setLocal(next: LocalConcept) {
    localRef.current = next;
    setLocalConcept(next);
  }
  function setBase(next: ClientConceptualization | null) {
    baseRef.current = next;
    setConcept(next);
  }

  const host: ConceptSaveHost = {
    isOpen,
    currentLocal: () => localRef.current,
    // Ждущая правка набрана до перечитывания: без подмены она вернула бы чужим полям старые значения.
    rebased: (clientId, fresh, next) => { setBase(fresh); setLocal(next); saver.amend(clientId, next); },
    acked: (saved) => { baseRef.current = saved; },
  };

  // Досылка при уходе (`leaving`) — тот же путь с keepalive: скрытая вкладка потом видит итог; после размонтирования setState — no-op.
  // База — синхронно, в момент отправки: досылка прежнему клиенту при смене берёт ЕГО версию, до обнуления карточки.
  async function send(clientId: UserId, local: LocalConcept, { leaving }: { leaving: boolean }) {
    const how = { leaving, own: ownSaves.start(clientId), restore: sameId(restoreFor.current, clientId), restoreSavedAt: restoreSavedAt.current };
    if (how.restore) { restoreFor.current = null; restoreSavedAt.current = undefined; }
    if (isOpen(clientId)) setSaveStatus('saving');
    try {
      const saved = await saveConceptPatch(host, clientId, baseRef.current, local, how);
      how.own.answered();
      if (!isOpen(clientId)) return;
      setBase(saved);
      setConceptError('');
      setSavedAt(saved?.updatedAt ? new Date(saved.updatedAt) : new Date());
      setSaveStatus('saved'); // не гаснет: «✓ Сохранено в ЧЧ:ММ» висит до следующей правки (issue #879, шаг A)
    } catch (e) {
      if (isAnswer(e)) how.own.answered();
      // Карточка уже другого клиента или закрыта — показать отказ негде, но молчать нельзя.
      if (leaving || !isOpen(clientId)) reportClientError({ message: 'concept save failed after leaving the client', section: SECTION, error: e });
      if (!isOpen(clientId)) return;
      if (how.restore) { restoreFor.current = clientId; restoreSavedAt.current = how.restoreSavedAt; } // откат не дошёл: «Повторить»
      setSaveStatus('error'); // «Не сохранилось» и «Повторить» рисует SaveStatusLine
      const over = conceptOverLimitField(local);
      setConceptError(over ? conceptOverLimitText(over, tr) : saveFailureText(e)); // иначе причина — сеть, 5xx, 413
    }
  }

  const saver = usePendingSave<UserId, LocalConcept>({
    delayMs: 700,
    send,
    isSameKey: sameId,
    serial: true,
    onLeaveError: (e: unknown) => reportClientError({ message: 'concept leave save failed', section: SECTION, error: e }),
  });

  // Холст «Графических карт» дописал в поля (#963): списки — из ответа сервера, неотправленные правки — поверх.
  // Ждущее сохранение пересобирается: иначе ушли бы старые списки и стёрли дописанное холстом.
  useConceptAppended(({ clientId, concept: saved }) => {
    if (!isOpen(clientId)) return;
    const next = mergeAppended(concept, localRef.current, saved);
    setBase(saved);
    setLocal(next);
    if (saveStatus === 'pending' || saveStatus === 'saving') saver.schedule(clientId, next);
    else saver.amend(clientId, next); // «сохранено» — про прошлую запись, следующая может уже ждать
  });

  function patchConcept(patch: LocalConcept) {
    const clientId = openClientIdRef.current;
    if (clientId == null || load.failed) return;
    const next = { ...localRef.current, ...patch };
    setLocal(next);
    setSaveStatus('pending');
    saver.schedule(clientId, next);
  }

  /** «Восстановить» версию из истории: её поля уходят автосохранением с флагом restore. */
  function restoreConcept(fields: LocalConcept, savedAt?: string) {
    const clientId = openClientIdRef.current;
    if (clientId == null || load.failed) return;
    restoreFor.current = clientId; restoreSavedAt.current = savedAt;
    patchConcept(fields);
  }

  // «Повторить» после ошибки: текущая версия правок открытого клиента уходит сразу (взведённый таймер
  // заменяется — один запрос).
  function retrySave() {
    const clientId = openClientIdRef.current;
    if (clientId == null) return;
    api.trackEvent(CONCEPT_SAVE_RETRY_EVENT);
    saver.schedule(clientId, localRef.current);
    saver.flush();
  }

  function toggleId(field: 'schemaIds' | 'modeIds' | 'concernIds', id: string) {
    const current = (localRef.current[field] ?? concept?.[field] ?? []) as string[];
    patchConcept({ [field]: current.includes(id) ? current.filter(x => x !== id) : [...current, id] });
  }

  /** Смена клиента: ожидающая правка сразу уходит прежнему клиенту, карточка обнуляется. */
  function resetForClient() {
    saver.flush();
    restoreFor.current = null; restoreSavedAt.current = undefined; // недошедший откат сбрасывается вместе с правками карточки
    setBase(null);
    setLocal({});
    setConceptError('');
    setSaveStatus('idle'); // статус — состояние клиента: «Не сохранилось» прежнего не переезжает к новому (#879)
    setSavedAt(null);
    setLoad({ failed: false, reloading: false });
  }

  function loadConcept(fetched: ClientConceptualization | null, failed = false) {
    setLoad({ failed, reloading: false });
    setBase(fetched);
    if (fetched) setLocal(fetched);
  }

  async function reloadConcept() {
    const clientId = openClientIdRef.current;
    if (clientId == null) return;
    setLoad({ failed: true, reloading: true });
    const fetched = await api.getConceptualization(clientId).then((c) => ({ ok: true as const, c }), (error: unknown) => ({ ok: false as const, error }));
    if (!isOpen(clientId)) return; // поздний ответ прежнего клиента новую карточку не трогает
    if (fetched.ok) loadConcept(fetched.c);
    else { setLoad({ failed: true, reloading: false }); reportClientError({ message: 'concept reload failed', section: SECTION, error: fetched.error }); }
  }

  return {
    concept, localConcept, conceptError, saveStatus, savedAt, retrySave,
    load, reloadConcept: () => void reloadConcept(),
    activeSchemaIds: (localConcept.schemaIds ?? concept?.schemaIds ?? []) as string[],
    activeModeIds: (localConcept.modeIds ?? concept?.modeIds ?? []) as string[],
    activeConcernIds: localConcept.concernIds ?? concept?.concernIds ?? [],
    patchConcept, restoreConcept,
    toggleSchemaId: (id: string) => toggleId('schemaIds', id),
    toggleModeId: (id: string) => toggleId('modeIds', id),
    toggleConcernId: (id: string) => toggleId('concernIds', id),
    resetForClient, loadConcept,
  };
}
