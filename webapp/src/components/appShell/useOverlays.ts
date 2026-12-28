import { useState } from 'react';
import type { QuickActionId } from '../../../../shared/src/quickActions/quickActions';
import { isOverlayQuickAction, type OverlayQuickActionId } from '../quickActions/quickActionRouting';
import type { PlanFocus } from '../plans/planFocus';
import { useSettingsOpen } from '../settingsSheet/settingsLaunch';
import { useOpenFlags, type OverlayId } from './openOverlays';
import { useTaskOverlays } from '../taskRun/useTaskOverlays';

type TrackerTab = 'today' | 'history';

// Что открыто поверх раздела AppShell (openOverlays.ts) и данные этих оверлеев. Эффекты на закрытие
// (обновление Today/Profile, дисклеймер терапевта) живут в родителе: зависят от его section и роли.
// «Настройки» открывает и запрос снаружи (общий поиск, settingsLaunch.ts).
export function useOverlays() {
  const [flags, set] = useOpenFlags();
  const [showSettings, setShowSettings] = useSettingsOpen();
  const [quickAction, setQuickAction] = useState<OverlayQuickActionId | null>(null); // «+»/⌘K оверлеем
  const [caseNeedId, setCaseNeedId] = useState<string>(); // с какой потребностью позван разбор
  const [celebrationStreak, setCelebrationStreak] = useState<number | null>(null);
  const [plansFocus, setPlansFocus] = useState<PlanFocus | null>(null); // план из общего поиска
  const [schemaAutoStartTest, setSchemaAutoStartTest] = useState(false);
  const [schemaInitialTab, setSchemaInitialTab] = useState<'needs'|'schemas'|'modes'>('needs');
  const [schemaHighlight, setSchemaHighlight] = useState<string | undefined>();
  const [trackerNeedId, setTrackerNeedId] = useState<string | null>(null);
  const [trackerTab, setTrackerTab] = useState<TrackerTab>('today');
  const [historyView, setHistoryView] = useState<'day' | 'week'>('day');
  const [historyDate, setHistoryDate] = useState<string>(); // день, по которому тапнули в «Записях»
  const task = useTaskOverlays(set, setTrackerNeedId);

  const open = new Set<OverlayId>(flags);
  if (showSettings) open.add('settings');
  if (quickAction !== null) open.add('quickAction');
  if (celebrationStreak !== null) open.add('celebration');
  const isOpen = (ids: readonly OverlayId[]) => ids.some((id) => open.has(id));

  // Один вход для «+» и палитры: трекер — своим флагом, остальное — оверлеем.
  const runQuickAction = (id: QuickActionId) => {
    if (id === 'tracker') { setTrackerNeedId(null); set.tracker(true); }
    else if (isOverlayQuickAction(id)) { setCaseNeedId(undefined); setQuickAction(id); }
  };
  const openCase = (needId?: string) => { setCaseNeedId(needId); setQuickAction('case'); };
  /** «Итоги недели»: история сразу на вкладке «Неделя»; закрытие возвращает «День» и снимает выбранную дату. */
  const openWeek = () => { setHistoryView('week'); setTrackerTab('history'); set.history(true); };
  const closeHistory = () => { set.history(false); setTrackerTab('today'); setHistoryView('day'); setHistoryDate(undefined); };
  const openSchema = (opts?: { startTest?: boolean; tab?: 'needs' | 'schemas' | 'modes'; highlight?: string }) => {
    setSchemaAutoStartTest(!!opts?.startTest);
    setSchemaInitialTab(opts?.tab ?? 'needs');
    setSchemaHighlight(opts?.highlight);
    set.schemaInfo(true);
  };

  return {
    anyOpen: open.size > 0, anySheetOpen: open.size > (flags.has('palette') ? 1 : 0), isOpen,
    showSettings, setShowSettings,
    showPractices: flags.has('practices'), setShowPractices: set.practices,
    showPlans: flags.has('plans'), setShowPlans: set.plans, plansFocus, setPlansFocus,
    showSchemaInfo: flags.has('schemaInfo'), setShowSchemaInfo: set.schemaInfo,
    schemaAutoStartTest, setSchemaAutoStartTest,
    schemaInitialTab,
    schemaHighlight, setSchemaHighlight,
    showTracker: flags.has('history'), setShowTracker: set.history,
    showTrackerOverlay: flags.has('tracker'),
    trackerNeedId, setTrackerNeedId,
    trackerTab, setTrackerTab, historyView, openWeek, closeHistory, caseNeedId, openCase, historyDate, setHistoryDate,
    showChildhoodWheel: flags.has('childhoodWheel'),
    showTherapistDisclaimer: flags.has('therapistDisclaimer'), setShowTherapistDisclaimer: set.therapistDisclaimer,
    showSosCard: flags.has('sosCard'), setShowSosCard: set.sosCard,
    cmdOpen: flags.has('palette'), setCmdOpen: set.palette,
    showTodayNote: flags.has('todayNote'), setShowTodayNote: set.todayNote,
    celebrationStreak, setCelebrationStreak,
    celebrationVisible: open.size === 1 && open.has('celebration'), // ждёт, пока экран итога закрыт
    quickAction, setQuickAction, runQuickAction, openSchema, ...task,
  };
}
