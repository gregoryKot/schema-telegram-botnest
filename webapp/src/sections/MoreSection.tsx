import { useState } from 'react';
import type { Section } from '../components/appShell/navigation';
import { JourneySheet } from '../components/JourneySheet';
import { WhySheet } from '../components/WhySheet';
import { HomeScreenOfferCard } from '../components/HomeScreenOfferCard';
import { SiteAccessCard } from '../components/SiteAccessCard';
import { TherapyNudgeCard } from '../components/therapy/TherapyNudgeCard';
import { trackHomeTile } from './today/trackHomeTile';
import { useTodayDiaries } from './today/useTodayDiaries';
import { useTherapistLink } from '../components/therapy/useTherapistLink';
import { LoadFailedAlert } from '../components/paper/LoadFailedAlert';
import { useMoreRows } from './more/useMoreRows';
import { MoreRows } from './more/MoreRows';
import { MoreServiceLine } from './more/MoreServiceLine';
import { TasksHub } from './tasks/TasksHub';
import { useTasksSheet } from './tasks/tasksLaunch';
import type { UserTask } from '../api';
import { useSelfMapLaunch } from './selfMapLaunch';
import { CaseFlowHost } from '../components/caseFlow/CaseFlowHost';
import { useCrisisLaunch } from './practice/crisisLaunch';
import { CrisisContactsSheet } from './practice/CrisisContactsSheet';
import '../styles/client-more.css';
import { Heart } from '../components/art/PaperArtSigns';

interface Props {
  onNavigate: (s: Section) => void;
  onOpenSchema: (opts?: { startTest?: boolean; tab?: 'needs' | 'schemas' | 'modes'; highlight?: string }) => void;
  onOpenAdvanced: () => void;
  onOpenTracker: (task?: UserTask) => void;
  onOpenChildhoodWheel: (task?: UserTask) => void;
  refreshKey?: number;
  onTasksChanged?: () => void;
  userRole?: 'CLIENT' | 'THERAPIST';
  onOpenTherapistCabinet?: () => void;
}

// «Ещё»: всё, что не входит в три действия главной (docs/design/CLIENT_SIMPLE_2026-10.md); на 390×844 — один экран:
// три группы, кризисный вход, служебное строкой; предложения (терапия, вход для сайта, значок) — ниже.
// Призыв к терапии — строка «Поговорить с кем-то» и карточка; третьей строки внизу нет (#2047).
// Кризисный вход — сразу лист с телефонами доверия (правило №7: не глубже одного нажатия).
export function MoreSection(p: Props) {
  const [why, setWhy] = useState(false);
  const [journey, setJourney] = useState(false);
  const tasks = useTasksSheet(); // открывается и ссылкой из уведомления (tasksLaunch)
  const [selfMap, setSelfMap] = useSelfMapLaunch(); // открывается и ссылкой из уведомления (selfMapLaunch)
  const [crisis, setCrisis] = useCrisisLaunch(); // открывается и строкой общего поиска (crisisLaunch)
  const { modeEntries } = useTodayDiaries(p.refreshKey);
  // Мост к терапевту терапевту не нужен. Роль из профиля приходит раньше кэша контакта
  // (therapy_is_therapist пишется после загрузки профиля), поэтому смотрим и на неё.
  const bridge = p.userRole !== 'THERAPIST';
  const link = useTherapistLink(p.refreshKey, bridge);
  const linkUnknown = bridge && link.unknown;
  const { rows, sheet, connected } = useMoreRows({
    ...p, linkUnknown,
    onOpenWhy: () => { trackHomeTile('why'); setWhy(true); },
    onOpenJourney: () => setJourney(true),
    onOpenTasks: tasks.show,
  });

  return (
    <div className="ds-page cm-page">
      <header className="pp-block pp-block--head cm-head">
        <div className="ds-eyebrow">Ещё</div>
        <h1 className="ds-h1">Всё остальное</h1>
      </header>
      <div className="cm-body">
      <MoreRows rows={rows} />
      {linkUnknown && <LoadFailedAlert title="Не удалось проверить связь с терапевтом." onRetry={link.reload} />}
      <button type="button" className="ds-list-row ds-list-row--nav ds-list-row--hover cm-crisis" onClick={() => setCrisis(true)}>
        <span className="pp-row-art"><Heart size="row" /></span>
        <span className="ds-list-title">Мне очень плохо</span>
        <span className="ds-chev" aria-hidden="true" />
      </button>

      <MoreServiceLine rows={rows} />
      {/* Предложения — после списка: со своим терапевтом карточка «Терапия» не нужна (строка связи уже в «Терапевт»). */}
      {bridge && !connected && !linkUnknown && <TherapyNudgeCard refreshKey={p.refreshKey} modeEntries={modeEntries} />}
      <HomeScreenOfferCard />
      {/* Последней: ждёт способы входа с сервера и не толкает то, что уже на экране. */}
      <SiteAccessCard />
      </div>

      {why && <WhySheet onClose={() => setWhy(false)} />}
      {crisis && <CrisisContactsSheet onClose={() => setCrisis(false)} />}
      {sheet}
      {journey && <JourneySheet onClose={() => setJourney(false)} onOpenTracker={() => p.onOpenTracker()} />}
      {selfMap && (
        <CaseFlowHost start="map" onClose={() => setSelfMap(false)} onOpenTracker={() => p.onOpenTracker()} onOpenSchema={p.onOpenSchema} />
      )}
      {tasks.open && (
        <TasksHub
          openTaskId={tasks.taskId}
          onClose={tasks.hide}
          onOpenTracker={p.onOpenTracker}
          onOpenChildhoodWheel={p.onOpenChildhoodWheel}
          refreshKey={p.refreshKey}
          onTasksChanged={p.onTasksChanged}
        />
      )}
    </div>
  );
}
