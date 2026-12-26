import { useCallback, useMemo } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, type ClientConceptualization } from '../../api';
import { planAddressArticle, planItemAddress } from '../../../../shared/src/therapy/plan/planAddress';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import { useTherapyClientList } from '../../components/therapist/useTherapyClientList';
import type { ClientConcept } from '../../components/therapist/guide/guideClientsPick';
import { guideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';

const BARE: Omit<Row, 'urlCode'> = { modeIds: [], schemaIds: [], concernIds: [] };
type ConceptLists = Partial<Pick<ClientConceptualization, 'modeIds' | 'schemaIds' | 'concernIds'>>;
type PlanSources = Pick<PlanItem, 'sourceAddress' | 'source'>[];
type Row = { urlCode: string; modeIds: string[]; schemaIds: string[]; concernIds: string[]; planSources?: PlanSources };
const planArticles = (sources: PlanSources = []) => [...new Set(sources.flatMap((s) => {
  const address = planItemAddress(s);
  return (address && planAddressArticle(address)) ?? [];
}))];

/** Клиенты терапевта и их записи концептуализации; грузится/ошибка/пусто — пустой список, раздел не страдает. */
export function useConceptClients(skip: boolean) {
  const fetcher = useCallback(() => (skip ? idle<Row[]>() : api.getConceptIndex().then((r): Row[] => r.clients)), [skip]);
  const { data: index, setData: setIndex } = useAsyncData<Row[]>(fetcher, []);
  const list = useTherapyClientList(skip);
  const clients = useMemo<ClientConcept[]>(() => (list ?? []).flatMap((c) => {
    const row = index.find((i) => i.urlCode === c.urlCode) ?? BARE; // без записей случая клиент всё равно выбираем
    const who = guideMarkClient(c);
    return who ? [{ ...who, modeIds: row.modeIds, schemaIds: row.schemaIds, concernIds: row.concernIds, planArticles: planArticles(row.planSources) }] : [];
  }), [list, index]);
  // Ответ сервера после «Добавить» или «Убрать»: индекс берёт его списки, имя в «У клиентов» меняется сразу.
  const changed = useCallback((code: string, saved: ConceptLists) => setIndex((rows) => {
    const planSources = rows.find((r) => r.urlCode === code)?.planSources;
    const next = { urlCode: code, modeIds: saved.modeIds ?? [], schemaIds: saved.schemaIds ?? [], concernIds: saved.concernIds ?? [], planSources };
    return [...rows.filter((r) => r.urlCode !== code), next];
  }), [setIndex]);
  return { clients, roster: useMemo(() => list ?? [], [list]), changed };
}
