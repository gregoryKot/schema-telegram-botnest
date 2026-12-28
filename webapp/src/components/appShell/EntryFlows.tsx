import { forgetInvite } from '../../../../shared/src/host/pendingLaunch';
import { ownTherapistRelation } from '../../../../shared/src/therapy/ownTherapist';
import { useCallback, useEffect, useState } from 'react';
import { api, reportClientError } from '../../api';
import { useConsentGate } from '../../hooks/useConsentGate';
import { useStartParam } from '../../hooks/useStartParam';
import { cacheClientRelation } from '../../utils/therapistContact';
import { requestTasksOpen } from '../../sections/tasks/tasksLaunch';
import { requestSelfMapOpen } from '../../sections/selfMapLaunch';
import { FirstEntryScreen } from '../firstEntry/FirstEntryScreen';
import { useFirstEntry } from '../firstEntry/useFirstEntry';
import { JoinConfirmSheet } from '../JoinConfirmSheet';
import { entryStep } from './entryQueue';
import { ReminderHint } from './ReminderHint';
import { useReminderHint } from './useReminderHint';
import type { useOverlays } from './useOverlays';

interface Join { joinKind: 'pair' | 'therapy'; joinCode: string }

// Входы в кабинет — очередью, а не стопкой: экран первого входа (useFirstEntry) → параметр
// запуска (ссылка-приглашение, трекер, задания, тест) → напоминание. Порядок и «один слой за раз»
// — entryQueue.ts (QA 2026-11, A-З7); конец очереди уходит в onDone. Отдельный компонент: AppShell
// на потолке размера (№10).
export function EntryFlows({ ov, onDone }: { ov: ReturnType<typeof useOverlays>; onDone: (done: boolean) => void }) {
  const consent = useConsentGate();
  const first = useFirstEntry(consent.state);
  const [linkHandled, setLinkHandled] = useState(false);
  const [join, setJoin] = useState<Join | null>(null);
  const [hintClosed, setHintClosed] = useState(false);
  const hint = useReminderHint(first.state === 'done' && linkHandled && join === null);
  const step = entryStep({
    first: first.state, linkHandled, join: join !== null,
    reminderHint: hintClosed ? 'skip' : hint.state,
  });

  useStartParam(first.state === 'done', (a) => {
    if (a.kind === 'join') setJoin({ joinKind: a.joinKind, joinCode: a.code });
    else if (a.kind === 'tracker') { ov.setTrackerNeedId(null); ov.setShowTrackerOverlay(true); }
    else if (a.kind === 'ysq') ov.openSchema({ startTest: true });
    else if (a.kind === 'selfmap') requestSelfMapOpen(); // useStartParam уже увёл на /more
    else if (a.kind === 'tasks') requestTasksOpen(a.taskId); // useStartParam уже увёл на /more
  }, () => setLinkHandled(true));

  useEffect(() => { if (step === 'done') onDone(true); }, [step, onDone]);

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
    {step === 'first' && first.plan && <FirstEntryScreen plan={first.plan} accept={consent.accept} acceptFailed={consent.failed} onDone={first.finish} />}
    {step === 'join' && join && <JoinConfirmSheet {...join} onClose={onJoinClosed} onJoined={onJoined} />}
    {step === 'reminder' && hint.settings && !ov.showTherapistDisclaimer && <ReminderHint settings={hint.settings} onClose={() => setHintClosed(true)} />}
  </>);
}
