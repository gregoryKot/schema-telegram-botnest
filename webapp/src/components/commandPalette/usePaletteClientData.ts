// Данные общего поиска с сервера: клиенты терапевта и заголовки из их карточек (в кабинете), статьи (у всех) и своё у клиента — задания и планы.
// Своё грузится только в режиме клиента, при открытии палитры; не загрузилось — пусто, строк нет.
import { useCallback, useMemo } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError, type ArticleSummary, type TherapyClientSummary } from '../../api';
import type { CaseworkTitle } from './caseworkRows';
import type { PaletteInput } from './paletteInput';

/** Планы в поиске — за год: больше ручка истории не отдаёт (src/api/plans.controller.ts). */
const PLAN_SEARCH_DAYS = 365;
type Own = PaletteInput['own'];
const EMPTY: Own = { tasks: [], plans: [] };
const NO_CLIENTS: TherapyClientSummary[] = [];
const NO_CASEWORK: CaseworkTitle[] = [];
const NO_ARTICLES: ArticleSummary[] = [];
/** Сбой загрузки строк не показывается (их просто нет), но уходит отчётом наверх. */
const failed = (what: string) => (e: unknown) => reportClientError({ message: `search: ${what} не загрузились`, section: 'commandPalette', error: e });

/** Загрузка одного списка строк: сбой уходит отчётом и пробрасывается — прежние строки остаются. */
const load = <T,>(what: string, request: Promise<T>): Promise<T> =>
  request.catch((e: unknown) => { failed(what)(e); throw e; });

export function usePaletteClientData(therapist: boolean, cabinet: boolean): { clients: TherapyClientSummary[]; casework: CaseworkTitle[]; own: PaletteInput['own']; articles: ArticleSummary[] } {
  const fetchClients = useCallback(async () => (therapist ? load('клиенты', api.getTherapyClients()) : idle<TherapyClientSummary[]>()), [therapist]);
  const fetchCasework = useCallback(
    async () => (therapist && cabinet ? load('заголовки карточек', api.getConceptIndex().then((r) => r.titles ?? [])) : idle<CaseworkTitle[]>()),
    [therapist, cabinet],
  );
  const fetchArticles = useCallback(() => load('статьи', api.listArticles()), []);
  const fetchTasks = useCallback(async () => (cabinet ? idle<Own['tasks']>() : load('задания', api.getTasks())), [cabinet]);
  const fetchPlans = useCallback(async () => (cabinet ? idle<Own['plans']>() : load('планы', api.getPlanHistory(PLAN_SEARCH_DAYS))), [cabinet]);
  const { data: clients } = useAsyncData<TherapyClientSummary[]>(fetchClients, NO_CLIENTS);
  const { data: casework } = useAsyncData<CaseworkTitle[]>(fetchCasework, NO_CASEWORK);
  const { data: articles } = useAsyncData<ArticleSummary[]>(fetchArticles, NO_ARTICLES);
  const { data: tasks } = useAsyncData<Own['tasks']>(fetchTasks, EMPTY.tasks);
  const { data: plans } = useAsyncData<Own['plans']>(fetchPlans, EMPTY.plans);
  const own = useMemo(() => ({ tasks, plans }), [tasks, plans]);
  return { clients, casework: therapist && cabinet ? casework : NO_CASEWORK, own: cabinet ? EMPTY : own, articles };
}
