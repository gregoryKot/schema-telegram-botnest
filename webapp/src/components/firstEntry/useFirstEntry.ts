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
}

export type FirstEntryState = 'checking' | 'show' | 'done';

// Неудачный запрос — null: «не знаем» не равно «пусто», новичком человека не называем.
const loaded = <T>(request: Promise<T>, what: string): Promise<{ value: T } | null> =>
  request.then((value) => ({ value })).catch((error: unknown) => {
    reportClientError({ message: `first entry: ${what} не загрузились`, section: 'appshell.bootstrap', error });
    return null;
  });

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
  const invite = parseStartParam(showInvite());
  const path = consent !== 'renew' && !hasRecords && !!journey && profile?.value.role === 'CLIENT'
    && !!relation && !ownTherapistRelation(relation.value)
    && !(invite?.kind === 'join' && invite.joinKind === 'therapy');
  // Старичку без отметки «видел» ставим её, чтобы не спрашивать сервер каждый вход.
  if (hasRecords && !seen) markWhySeen();
  if (!consent && !askForm && !(path && !seen)) return null;
  return { name: profile?.value.name?.split(' ')[0] ?? '', path, askForm, consent };
}

/** Один раз за жизнь страницы решает, нужен ли экран первого входа и что на нём. */
export function useFirstEntry(consent: ConsentState): { state: FirstEntryState; plan: FirstEntryPlan | null; finish: () => void } {
  // Первый ответ о согласиях фиксируется: принятие на самом экране не пересчитывает план.
  const [initial, setInitial] = useState<ConsentState | null>(null);
  if (initial === null && consent !== 'checking') setInitial(consent);
  const [finished, setFinished] = useState(false);

  const fetcher = useCallback(async (): Promise<{ plan: FirstEntryPlan | null }> => {
    if (initial === null) return idle();
    return { plan: await loadPlan(initial === 'needed' || initial === 'renew' ? initial : null) };
  }, [initial]);
  const { data } = useAsyncData<{ plan: FirstEntryPlan | null } | null>(fetcher, null);

  const plan = data?.plan ?? null;
  const finish = useCallback(() => {
    if (plan?.path) markWhySeen();
    setFinished(true);
  }, [plan]);
  const state: FirstEntryState = finished || (data && !plan) ? 'done' : plan ? 'show' : 'checking';
  return { state, plan, finish };
}
