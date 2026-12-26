import { forgetInvite } from '../../../../shared/src/host/pendingLaunch';
import { ownTherapistRelation } from '../../../../shared/src/therapy/ownTherapist';
import { useCallback, useEffect, useState } from 'react';
import { api, reportClientError } from '../../api';
import { useConsentGate } from '../../hooks/useConsentGate';
import { useStartParam } from '../../hooks/useStartParam';
import { cacheClientRelation } from '../../utils/therapistContact';
import { requestTasksOpen } from '../../sections/tasks/tasksLaunch';
import { requestSelfMapOpen } from '../../sections/selfMapLaunch';
import { AddressFormPicker } from '../AddressFormPicker';
import { ConsentScreen } from '../ConsentScreen';
import { JoinConfirmSheet } from '../JoinConfirmSheet';
import { entryStep } from './entryQueue';
import { ReminderHint } from './ReminderHint';
import { useReminderHint } from './useReminderHint';
import type { useOverlays } from './useOverlays';

interface Join { joinKind: 'pair' | 'therapy'; joinCode: string }

// Входы в кабинет (этап 2 docs/archive/ONE_FRONTEND_PLAN.md) — очередью, а не стопкой: вопрос «ты/вы» →
// согласия при первом входе → параметр запуска (ссылка-приглашение, трекер, задания, тест). Порядок и «один слой
// за раз» — entryQueue.ts (QA 2026-11, A-З7); конец очереди уходит в onDone, по нему открываются
// автопоказы «Сегодня». Отдельный компонент: AppShell на потолке размера (№10).
export function EntryFlows({ ov, onDone }: { ov: ReturnType<typeof useOverlays>; onDone: (done: boolean) => void }) {
  const consent = useConsentGate();
  const [addressDone, setAddressDone] = useState(false);
  const [linkHandled, setLinkHandled] = useState(false);
  const [join, setJoin] = useState<Join | null>(null);
  const [hintClosed, setHintClosed] = useState(false);
  const hint = useReminderHint(addressDone && consent.state === 'done' && linkHandled && join === null);
  const step = entryStep({
    addressDone, consent: consent.state, linkHandled, join: join !== null,
    reminderHint: hintClosed ? 'skip' : hint.state,
  });

  useStartParam(addressDone && consent.state === 'done', (a) => {
    if (a.kind === 'join') setJoin({ joinKind: a.joinKind, joinCode: a.code });
    else if (a.kind === 'tracker') { ov.setTrackerNeedId(null); ov.setShowTrackerOverlay(true); }
    else if (a.kind === 'ysq') ov.openSchema({ startTest: true });
    else if (a.kind === 'selfmap') requestSelfMapOpen(); // useStartParam уже увёл на /more
    else if (a.kind === 'tasks') requestTasksOpen(a.taskId); // useStartParam уже увёл на /more
  }, () => setLinkHandled(true));

  useEffect(() => { if (step === 'done') onDone(true); }, [step, onDone]);
  const onAddressDone = useCallback(() => setAddressDone(true), []);

  // Приглашение хранится до ответа: согласие подтвердил сервер или человек закрыл лист.
  const onJoinClosed = useCallback(() => { forgetInvite(); setJoin(null); }, []);
  const onJoined = useCallback((kind: 'pair' | 'therapy') => {
    forgetInvite();
    // Пара закрывается сразу; терапевт — после «Понятно» на «Доступ открыт» (инцидент 2026-10-26).
    if (kind === 'pair') setJoin(null);
    // Связь с терапевтом кэшируется для «Написать терапевту»; пара читается
    // листом настроек при каждом открытии, держать копию негде.
    if (kind === 'therapy') {
      api.getTherapyRelation().then(r => cacheClientRelation(ownTherapistRelation(r)))
        .catch((e: unknown) => reportClientError({ message: 'join therapy: связь не обновилась', section: 'appshell.bootstrap', error: e }));
    }
  }, []);

  return (<>
    {step === 'address' && <AddressFormPicker onDone={onAddressDone} />}
    {step === 'consent' && <ConsentScreen onAccept={consent.accept} failed={consent.failed} startAt={consent.state === 'renew' ? 'privacy' : 'welcome'} />}
    {step === 'join' && join && <JoinConfirmSheet {...join} onClose={onJoinClosed} onJoined={onJoined} />}
    {step === 'reminder' && hint.settings && !ov.showTherapistDisclaimer && <ReminderHint settings={hint.settings} onClose={() => setHintClosed(true)} />}
  </>);
}
