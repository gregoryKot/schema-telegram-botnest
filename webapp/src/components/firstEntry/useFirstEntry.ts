import { useCallback, useState } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import type { ConsentState } from '../../hooks/useConsentGate';
import { shouldAskAddressForm } from '../../../../shared/src/settings/addressFormPrompt';
import { showInvite } from '../../../../shared/src/host/pendingLaunch';
import { parseStartParam } from '../../../../shared/src/host/startParam';
import { ownTherapistRelation } from '../../../../shared/src/therapy/ownTherapist';
import { isWhySeen, markWhySeen } from '../../sections/today/whySeen';

/** Что показать на экране первого входа. */
export interface FirstEntryPlan {
  name: string;
  /** Новичок без терапевта: путь из пяти шагов. */
  path: boolean;
  askForm: boolean;
  consent: 'needed' | 'renew' | null;
  /** Путь этому человеку уже решён: после «Начать» ставим отметку «видел». */
  settled: boolean;
}

export type FirstEntryState = 'checking' | 'show' | 'done';

// Неудачный запрос — null: «не знаем» не равно «пусто», новичком человека не называем.
const loaded = <T>(request: Promise<T>, what: string): Promise<{ value: T } | null> =>
  request.then((value) => ({ value })).catch((error: unknown) => {
    reportClientError({ message: `first entry: ${what} не загрузились`, section: 'appshell.bootstrap', error });
    return null;
  });

// Согласие нужно — окно встаёт сразу: пока грузится остальное (или не загрузилось), кабинет закрыт.
const consentOnly = (consent: FirstEntryPlan['consent']): FirstEntryPlan | null =>
  consent ? { name: '', path: false, askForm: false, consent, settled: false } : null;

async function loadPlan(consent: FirstEntryPlan['consent']): Promise<FirstEntryPlan | null> {
  const settings = await loaded(api.getSettings(), 'настройки');
  const askForm = !!settings && shouldAskAddressForm(settings.value.addressForm);
  const seen = isWhySeen();
  if (!consent && !askForm && seen) return null;

  const [profile, journey, relation] = await Promise.all([
    loaded(api.getProfile(), 'профиль'),
    loaded(api.getJourney(), 'записи'),
    loaded(api.getTherapyRelation(), 'связь с терапевтом'),
  ]);
  const hasRecords = !!journey && journey.value.items.length > 0;
  // Путь не для него никогда: есть записи, не клиент или клиент терапевта.
  const never = hasRecords || (!!profile && profile.value.role !== 'CLIENT')
    || (!!relation && !!ownTherapistRelation(relation.value));
  const invite = parseStartParam(showInvite());
  const path = consent !== 'renew' && !never && !!journey && !!profile && !!relation
    && !(invite?.kind === 'join' && invite.joinKind === 'therapy');
  // Отметка «видел», чтобы не спрашивать сервер каждый вход. До согласия на сервер ничего не пишем.
  if (never && !seen && !consent) markWhySeen();
  if (!consent && !askForm && !(path && !seen)) return null;
  return { name: profile?.value.name?.split(' ')[0] ?? '', path, askForm, consent, settled: path || never };
}

// Один раз за жизнь страницы решает, нужен ли экран первого входа и что на нём. `known` — решено в прошлый
// заход; `open` — кабинет уже открыт без ответа: поверх него встаёт только согласие, остальное — в другой раз.
export function useFirstEntry(consent: ConsentState, known: boolean, open: boolean): { state: FirstEntryState; plan: FirstEntryPlan | null; finish: () => void } {
  // Первый ответ о согласиях фиксируется: принятие на самом экране не пересчитывает план.
  const [initial, setInitial] = useState<ConsentState | null>(null);
  if (initial === null && consent !== 'checking') setInitial(consent);
  const [finished, setFinished] = useState(false);

  const needed = initial === 'needed' || initial === 'renew' ? initial : null;

  const fetcher = useCallback(async (): Promise<{ plan: FirstEntryPlan | null }> => {
    if (initial === null) return idle();
    try {
      return { plan: await loadPlan(needed) };
    } catch (error) {
      reportClientError({ message: 'first entry: экран не собрался', section: 'appshell.bootstrap', error });
      return { plan: consentOnly(needed) };
    }
  }, [initial, needed]);
  const { data } = useAsyncData<{ plan: FirstEntryPlan | null } | null>(fetcher, null);

  const plan = data && !open ? data.plan : consentOnly(needed);
  const finish = useCallback(() => {
    if (plan?.settled) markWhySeen();
    setFinished(true);
  }, [plan]);
  const nothing = initial === null ? known : (open && !needed) || (data !== null && !data.plan);
  const state: FirstEntryState = finished || nothing ? 'done' : plan ? 'show' : 'checking';
  return { state, plan, finish };
}
