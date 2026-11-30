import type { GuideConceptAddFrom } from '../../../../shared/src/share/analyticsCabinetGuide';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type UserId } from '../../api';
import { useTherapyClientList } from '../../components/therapist/useTherapyClientList';
import { useScreenShare } from '../../components/appShell/screenShareMode';
import { GuideClientScope } from '../../components/therapist/guide/GuideClientScope';
import { CONCEPT_FIELD } from '../../components/therapist/guide/useDetailConceptAdd';
import { GuideClientsPickContext, type ClientConcept, type GuideEntryKind } from '../../components/therapist/guide/guideClientsPick';
import { guideMarkClient, type GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';

const NONE: readonly string[] = [];
type Row = { clientId: string; modeIds: string[]; schemaIds: string[]; concernIds: string[] };

/** Клиенты терапевта и их записи концептуализации; грузится/ошибка/пусто — пустой список, раздел не страдает. */
function useConceptClients(skip: boolean) {
  const [index, setIndex] = useState<Row[]>([]);
  const list = useTherapyClientList(skip);
  useEffect(() => {
    if (skip) return;
    let alive = true;
    api.getConceptIndex().then((r) => { if (alive) setIndex(r.clients); }, () => {});
    return () => { alive = false; };
  }, [skip]);
  const clients = useMemo<ClientConcept[]>(() => (list ?? []).flatMap((c) => {
    const row = index.find((i) => String(i.clientId) === String(c.telegramId));
    const who = guideMarkClient(c);
    return row && who ? [{ ...who, modeIds: row.modeIds, schemaIds: row.schemaIds, concernIds: row.concernIds }] : [];
  }), [list, index]);
  // Запись уже дописана на сервере: индекс догоняет, чтобы имя сразу появилось в «У клиентов».
  const added = useCallback((clientId: UserId, kind: GuideEntryKind, id: string) => setIndex((rows) => {
    const key = String(clientId);
    const row = rows.find((r) => r.clientId === key) ?? { clientId: key, modeIds: [], schemaIds: [], concernIds: [] };
    const next = { ...row, [CONCEPT_FIELD[kind]]: [...new Set([...row[CONCEPT_FIELD[kind]], id])] };
    return [...rows.filter((r) => r !== row), next];
  }), []);
  return { clients, roster: useMemo(() => list ?? [], [list]), added };
}

/**
 * Клиент контекста «Справочника»: заданный карточкой (`fixed`) или выбранный тапом по имени в блоке «У клиентов»
 * листа. `scope` оборачивает раздел: плашка «Для клиента» (с «×» только у выбранного здесь) или блок «У клиентов».
 * Запись листа дописывается в концептуализацию клиента (`add`) — из плашки или из «Добавить клиенту».
 */
export function useReferenceClient(fixed?: GuideMarkClient) {
  const screenShare = useScreenShare(); // показ экрана: в справочнике только клиент карточки
  const { clients, roster, added } = useConceptClients(!!fixed || screenShare);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = pickedId && !screenShare ? clients.find((c) => String(c.id) === pickedId) ?? null : null;
  const pick = useCallback((c: ClientConcept, kind: GuideEntryKind) => {
    api.trackEvent('guide_client_context_open', { from: 'guide_clients', kind });
    setPickedId(String(c.id));
  }, []);
  const leave = useCallback(() => setPickedId(null), []);
  const add = useCallback(async (clientId: UserId, kind: GuideEntryKind, id: string, from: GuideConceptAddFrom) => {
    await api.appendConceptualization(clientId, { [CONCEPT_FIELD[kind]]: [id] });
    api.trackEvent('guide_concept_add', { kind, from });
    added(clientId, kind, id);
  }, [added]);
  const pickValue = useMemo(() => ({ clients, pick, roster, add }), [clients, pick, roster, add]);
  const onAdd = useMemo(() => picked && ((kind: GuideEntryKind, id: string) => add(picked.id, kind, id, 'badge')), [picked, add]);
  const scope = (children: ReactNode) => (fixed || screenShare ? children : (
    <GuideClientsPickContext.Provider value={pickValue}>
      <GuideClientScope
        client={picked ?? undefined} modeIds={picked?.modeIds ?? NONE} schemaIds={picked?.schemaIds ?? NONE}
        concernIds={picked?.concernIds ?? NONE} onLeave={leave} onAdd={onAdd ?? undefined}
      >
        {children}
      </GuideClientScope>
    </GuideClientsPickContext.Provider>
  ));
  return { client: fixed ?? picked ?? undefined, scope };
}
