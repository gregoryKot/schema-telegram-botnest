// Данные общего поиска с сервера: клиенты терапевта и заголовки из их карточек (в кабинете), статьи (у всех) и своё у клиента — задания и планы.
// Своё грузится только в режиме клиента, при открытии палитры; не загрузилось — пусто, строк нет.
import { useEffect, useState } from 'react';
import { api, reportClientError, type ArticleSummary, type TherapyClientSummary } from '../../api';
import type { CaseworkTitle } from './caseworkRows';
import type { PaletteInput } from './paletteInput';

/** Планы в поиске — за год: больше ручка истории не отдаёт (src/api/plans.controller.ts). */
const PLAN_SEARCH_DAYS = 365;
const EMPTY: PaletteInput['own'] = { tasks: [], plans: [] };
/** Сбой загрузки строк не показывается (их просто нет), но уходит отчётом наверх. */
const failed = (what: string) => (e: unknown) => reportClientError({ message: `search: ${what} не загрузились`, section: 'commandPalette', error: e });

export function usePaletteClientData(therapist: boolean, cabinet: boolean): { clients: TherapyClientSummary[]; casework: CaseworkTitle[]; own: PaletteInput['own']; articles: ArticleSummary[] } {
  const [clients, setClients] = useState<TherapyClientSummary[]>([]);
  const [own, setOwn] = useState(EMPTY);
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  useEffect(() => {
    if (therapist) api.getTherapyClients().then(setClients).catch(failed('клиенты'));
  }, [therapist]);
  const [casework, setCasework] = useState<CaseworkTitle[]>([]);
  useEffect(() => {
    if (!therapist || !cabinet) return;
    let alive = true;
    api.getConceptIndex().then((r) => { if (alive) setCasework(r.titles ?? []); }).catch(failed('заголовки карточек'));
    return () => { alive = false; };
  }, [therapist, cabinet]);
  useEffect(() => {
    let alive = true;
    api.listArticles().then((list) => { if (alive) setArticles(list); }).catch(failed('статьи'));
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (cabinet) return;
    let alive = true;
    api.getTasks().then((tasks) => { if (alive) setOwn((o) => ({ ...o, tasks })); }).catch(failed('задания'));
    api.getPlanHistory(PLAN_SEARCH_DAYS).then((plans) => { if (alive) setOwn((o) => ({ ...o, plans })); }).catch(failed('планы'));
    return () => { alive = false; };
  }, [cabinet]);
  return { clients, casework: therapist && cabinet ? casework : [], own: cabinet ? EMPTY : own, articles };
}
