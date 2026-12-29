import { rememberMenu } from '../therapist/shapeMemory';
import { readLocal, readSession, removeLocal, writeLocal, writeSession } from '../../../../shared/src/utils/safeLocalStorage';
import { useEffect, useState } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { api, reportClientError, type PracticePlan, type TherapyClientSummary } from '../../api';
import type { Need } from '../../types';
import { cacheClientRelation, cacheTherapistContact } from '../../utils/therapistContact';
import { humanizeThrown } from '../../../../shared/src/api/humanizeError';
import { describeFailure } from '../../../../shared/src/api/describeFailure';
import { CHILDHOOD_DONE_KEY, THERAPIST_MODE_KEY, cacheMyPatternsFromProfile } from '../../utils/storageKeys';
import { cacheTherapistMode } from './therapistModeCache';
import { mirrorServerYsq } from '../../../../shared/src/hooks/ysqMirrorSync';
import { useDayRatings } from '../../../../shared/src/today/useDayRatings';
import { deviceTimeZone } from '../../../../shared/src/utils/deviceTimeZone';
// Ре-экспорт для AppShell. Это день ЗАГРУЗКИ бандла; живой день, который
// сменяется в полночь, — `todayDate` из хука ниже.
export { TODAY_DATE } from '../../../../shared/src/utils/todayConstants';

export const forgetChildhoodDone = () => removeLocal(CHILDHOOD_DONE_KEY); // владелец ключа зеркала
interface Params {
  navigate: NavigateFunction;
  initialPathname: string;
}

// Одиннадцать фоновых источников грузятся на монтировании AppShell. Раньше
// каждый глушился `.catch(() => {})` — обработанная авария невидимее
// необработанной (CLAUDE.md, правило №14). Дороже всех getProfile(): упав
// молча, он оставлял терапевта в клиентском интерфейсе без кабинета и без
// объяснения. Экран по-прежнему не роняем — фолбэки те же, что были — но
// имена упавших источников копим и шлём ОДНИМ отчётом на монтирование
// (троттлинг: авария валит всё разом, отчёт на каждый источник = шум).
// У имени — причина из закрытого списка describeFailure («профиль [HTTP 503]»,
// «YSQ [parse]»): без неё сеть, лимит и битое тело в отчёте неразличимы.
export function useBootstrapLoad({ navigate, initialPathname }: Params) {
  const [error, setError] = useState<string | null>(null);
  // Оценки дня: день устройства явной датой, перечитывание в полночь, офлайн-
  // очередь поверх ответа — shared/today/useDayRatings (одна механика с мини-аппом).
  // Исход первой загрузки идёт в общий отчёт ниже (один отчёт на монтирование).
  // Исход — причина сбоя или null, если загрузилось.
  const [dayLoad] = useState(() => {
    let resolve: (failure: string | null) => void = () => {};
    const promise = new Promise<string | null>((r) => { resolve = r; });
    return { promise, resolve };
  });
  const day = useDayRatings<Need>(api, {
    onLoaded: () => dayLoad.resolve(null),
    onError: (e, initial) => {
      if (!initial) {
        reportClientError({ message: 'appshell: оценки нового дня не загрузились', section: 'appshell.bootstrap', error: e });
        return;
      }
      setError(humanizeThrown(e, 'Не удалось загрузить потребности и оценки'));
      dayLoad.resolve(describeFailure(e));
    },
  });
  const [userRole, setUserRole] = useState<'CLIENT' | 'THERAPIST'>('CLIENT');
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [pendingPlans, setPendingPlans] = useState<PracticePlan[]>([]);
  const [childhoodRatings, setChildhoodRatings] = useState<Record<string, number>>({});
  const [therapistClients, setTherapistClients] = useState<TherapyClientSummary[]>([]);
  const [menuWait, setMenuWait] = useState(true); // роль и клиенты ещё не пришли: меню кабинета держит их места

  useEffect(() => {
    const failed: string[] = [];
    const failedAs = (name: string, why: string) => { failed.push(`${name} [${why}]`); };
    const fail = (name: string) => (err: unknown) => failedAs(name, describeFailure(err));

    const initPromise = !readSession('init_done')
      ? api.init(deviceTimeZone())
          .then(() => writeSession('init_done', '1'))
          .catch(fail('init'))
      : Promise.resolve();

    const activityPromise = api.recordActivity().catch(fail('активность'));

    // Очередь отложенных оценок (сеть легла в прошлый визит, правило №3 —
    // тот же outbox, что в мини-аппе) — один флаш на старте, как там.
    const outboxPromise = api.flushOutbox().catch(fail('отложенные оценки'));

    // Согласия (getDisclaimer/acceptDisclaimer) — hooks/useConsentGate: молча
    // принимать их нельзя, нужен экран.

    const needsRatingsPromise = dayLoad.promise.then((why) => { if (why) failedAs('needs/ratings', why); });

    const plansPromise = api.getPendingPlans().then(setPendingPlans).catch(fail('задания'));

    const childhoodPromise = api.getChildhoodRatings().then(r => {
      if (Object.keys(r).length > 0) { setChildhoodRatings(r); writeLocal(CHILDHOOD_DONE_KEY, '1'); } else forgetChildhoodDone();
    }).catch(fail('колесо детства'));

    const ysqPromise = mirrorServerYsq(api).catch(fail('YSQ'));

    // Серверное предпочтение «кабинет vs клиент» (правило №16 — GET
    // /api/user-flags был доступен только мини-аппу; тот же therapistMode
    // читает и пишет /api/therapy/therapist-view, здесь только читаем для
    // дефолтного роутинга). Не блокируем профиль её отказом — фолбэк ниже
    // ведёт себя как раньше (пусто = «начинать с кабинета»).
    // Аннотация возврата, а не каст: без неё фолбэк даёт `{}`, тип
    // схлопывается в объединение и therapistMode перестаёт читаться (поймано
    // сборкой webapp после слияния с #411).
    const flagsPromise = api
      .getUserFlags()
      .catch((err: unknown): { therapistMode?: boolean } => {
        fail('флаги')(err);
        return {};
      });

    const profilePromise = Promise.all([api.getProfile(), flagsPromise]).then(([p, serverFlags]) => {
      setUserRole(p.role);
      // Психолог по умолчанию попадает в кабинет (запрос: «если я психолог —
      // всегда начинать со странички психолога»). Уважаем явный выбор
      // клиентского режима: локальный (localStorage '0') или, если этот
      // браузер видит терапевта впервые, сделанный на другой площадке
      // (мини-апп) — тот же аккаунт, серверный therapistMode===false.
      if (p.role === 'THERAPIST') {
        const pref = readLocal(THERAPIST_MODE_KEY);
        const wantsCabinet = pref !== null ? pref !== '0' : serverFlags.therapistMode !== false;
        const onDefaultLanding = initialPathname === '/' || initialPathname === '/today';
        if (wantsCabinet && !initialPathname.startsWith('/cabinet') && onDefaultLanding) {
          cacheTherapistMode(true);
          navigate('/cabinet');
        } else if (pref === null) {
          cacheTherapistMode(wantsCabinet);
        }
      } else {
        // Не терапевт: флаг '1' мог остаться от снятой роли (её сняли на другой площадке) —
        // сбрасываем, иначе «← Назад» с /account ведёт в /cabinet. replace: запись /cabinet
        // не остаётся в истории, и браузерный «Назад» не вернёт клиента в кабинет.
        if (readLocal(THERAPIST_MODE_KEY) === '1') cacheTherapistMode(false);
        if (initialPathname.startsWith('/cabinet')) navigate('/today', { replace: true });
      }
      if (p.name) setDisplayName(p.name);
      cacheMyPatternsFromProfile(p); // пустой список с сервера — тоже правда (#939)
      // Дальше — вложенные запросы. Возвращаем их промис из колбэка: иначе
      // profilePromise резолвится раньше, чем клиенты/связь с терапевтом
      // отработают, и их сбой не попадёт во флаш отчёта ниже.
      if (p.role === 'THERAPIST') {
        cacheTherapistContact({ role: 'THERAPIST', partnerName: null, myId: null, myName: p.name });
        return api.getTherapyClients().then((list) => { setTherapistClients(list); rememberMenu(list.length); }).catch(fail('клиенты терапевта'));
      } else {
        return api.getTherapyRelation().then(cacheClientRelation).catch(fail('связь с терапевтом'));
      }
    }).catch(fail('профиль')).finally(() => setMenuWait(false));

    void Promise.allSettled([initPromise, activityPromise, outboxPromise, needsRatingsPromise, plansPromise, childhoodPromise, ysqPromise, profilePromise])
      .then(() => { // allSettled не отклоняется, источники пойманы выше; отчёт сам не бросает
        if (failed.length) {
          reportClientError({ message: 'appshell bootstrap fail', section: 'appshell.bootstrap', cause: failed.join(', ') });
        }
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- намеренно неполные зависимости (mount-only / стабильные ссылки); добавление рискует ре-фетч-циклами
  }, []);

  return {
    needs: day.needs, ratings: day.ratings, setRatings: day.setRatings,
    saved: day.saved, setSaved: day.setSaved, yesterdayRatings: day.yesterdayRatings,
    todayDate: day.today,
    loading: day.loading, error,
    userRole, setUserRole,
    displayName, setDisplayName,
    pendingPlans, setPendingPlans,
    childhoodRatings, setChildhoodRatings,
    therapistClients, setTherapistClients, menuWait,
  };
}
