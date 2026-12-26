import type { GuideConceptAddFrom } from '../../../../shared/src/share/analyticsCabinetGuide';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, type ClientConceptualization } from '../../api';
import { planAddressArticle, planItemAddress } from '../../../../shared/src/therapy/plan/planAddress';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import { announceConceptAppended } from '../../components/modeMap/conceptAppendedEvent';
import { useTherapyClientList } from '../../components/therapist/useTherapyClientList';
import { useScreenShare } from '../../components/appShell/screenShareMode';
import { GuideClientScope } from '../../components/therapist/guide/GuideClientScope';
import { CONCEPT_FIELD } from '../../components/therapist/guide/useDetailConceptAdd';
import { GuideClientsPickContext, type ClientConcept, type GuideEntryKind } from '../../components/therapist/guide/guideClientsPick';
import { guideMarkClient, type GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';

const NONE: readonly string[] = [];
type ConceptLists = Partial<Pick<ClientConceptualization, 'modeIds' | 'schemaIds' | 'concernIds'>>;
type PlanSources = Pick<PlanItem, 'sourceAddress' | 'source'>[];
type Row = { urlCode: string; modeIds: string[]; schemaIds: string[]; concernIds: string[]; planSources?: PlanSources };
const planArticles = (sources: PlanSources = []) => [...new Set(sources.flatMap((s) => {
  const address = planItemAddress(s);
  return (address && planAddressArticle(address)) ?? [];
}))];

/** Клиенты терапевта и их записи концептуализации; грузится/ошибка/пусто — пустой список, раздел не страдает. */
function useConceptClients(skip: boolean) {
  const fetcher = useCallback(() => (skip ? idle<Row[]>() : api.getConceptIndex().then((r): Row[] => r.clients)), [skip]);
  const { data: index, setData: setIndex } = useAsyncData<Row[]>(fetcher, []);
  const list = useTherapyClientList(skip);
  const clients = useMemo<ClientConcept[]>(() => (list ?? []).flatMap((c) => {
    const row = index.find((i) => i.urlCode === c.urlCode);
    const who = guideMarkClient(c);
    return row && who ? [{ ...who, modeIds: row.modeIds, schemaIds: row.schemaIds, concernIds: row.concernIds, planArticles: planArticles(row.planSources) }] : [];
  }), [list, index]);
  // Ответ сервера после «Добавить» или «Убрать»: индекс берёт его списки, имя в «У клиентов» меняется сразу.
  const changed = useCallback((code: string, saved: ConceptLists) => setIndex((rows) => {
    const planSources = rows.find((r) => r.urlCode === code)?.planSources;
    const next = { urlCode: code, modeIds: saved.modeIds ?? [], schemaIds: saved.schemaIds ?? [], concernIds: saved.concernIds ?? [], planSources };
    return [...rows.filter((r) => r.urlCode !== code), next];
  }), [setIndex]);
  return { clients, roster: useMemo(() => list ?? [], [list]), changed };
}

/**
 * Клиент контекста «Справочника»: заданный карточкой (`fixed`) или выбранный тапом по имени в блоке «У клиентов»
 * листа — только для этого листа: другой лист или список зовёт `leave`. `scope` оборачивает раздел: плашка «Для клиента»
 * (с «Ко всем клиентам» только у выбранного здесь) или блок «У клиентов».
 * Запись листа дописывается в концептуализацию клиента (`add`) и снимается оттуда (`remove`) — из плашки или из блока «У клиентов».
 */
export function useReferenceClient(fixed?: GuideMarkClient) {
  const screenShare = useScreenShare(); // показ экрана: в справочнике только клиент карточки
  const { clients, roster, changed } = useConceptClients(!!fixed || screenShare);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = pickedId && !screenShare ? clients.find((c) => String(c.id) === pickedId) ?? null : null;
  const pick = useCallback((c: ClientConcept, kind: GuideEntryKind) => {
    api.trackEvent('guide_client_context_open', { from: 'guide_clients', kind });
    setPickedId(String(c.id));
  }, []);
  const leave = useCallback(() => setPickedId(null), []);
  // Открытая карточка того же клиента узнаёт о перемене тем же событием, что от холста: её автосохранение не вернёт старое.
  const change = useCallback((op: 'add' | 'remove') => async (clientId: string, kind: GuideEntryKind, id: string, from: GuideConceptAddFrom) => {
    const body = { [CONCEPT_FIELD[kind]]: [id] };
    const saved = op === 'add' ? await api.appendConceptualization(clientId, body) : await api.removeFromConceptualization(clientId, body);
    if (op === 'add') api.trackEvent('guide_concept_add', { kind, from });
    else api.trackEvent('guide_concept_remove', { kind, from });
    if (!saved) return;
    changed(clientId, saved);
    announceConceptAppended({ clientId, concept: saved });
  }, [changed]);
  const add = useMemo(() => change('add'), [change]);
  const remove = useMemo(() => change('remove'), [change]);
  const pickValue = useMemo(() => ({ clients, pick, roster, add, remove }), [clients, pick, roster, add, remove]);
  const onAdd = useMemo(() => picked && ((kind: GuideEntryKind, id: string) => add(picked.id, kind, id, 'badge')), [picked, add]);
  const onRemove = useMemo(() => picked && ((kind: GuideEntryKind, id: string) => remove(picked.id, kind, id, 'badge')), [picked, remove]);
  const scope = (children: ReactNode) => (fixed || screenShare ? children : (
    <GuideClientsPickContext.Provider value={pickValue}>
      <GuideClientScope
        client={picked ?? undefined} modeIds={picked?.modeIds ?? NONE} schemaIds={picked?.schemaIds ?? NONE}
        concernIds={picked?.concernIds ?? NONE} onLeave={leave} onAdd={onAdd ?? undefined} onRemove={onRemove ?? undefined}
      >
        {children}
      </GuideClientScope>
    </GuideClientsPickContext.Provider>
  ));
  return { client: fixed ?? picked ?? undefined, scope, leave };
}
