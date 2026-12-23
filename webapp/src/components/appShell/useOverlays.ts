import { useState } from 'react';
import type { QuickActionId } from '../../../../shared/src/quickActions/quickActions';
import { isOverlayQuickAction, type OverlayQuickActionId } from '../quickActions/quickActionRouting';
import type { PlanFocus } from '../plans/planFocus';
import { useSettingsOpen } from '../settingsSheet/settingsLaunch';
import { useOpenFlags, type OverlayId } from './openOverlays';

type TrackerTab = 'today' | 'history';

// Что открыто поверх раздела AppShell (openOverlays.ts) и данные этих оверлеев. Эффекты на закрытие
// (обновление Today/Profile, дисклеймер терапевта) живут в родителе: зависят от его section и роли.
// «Настройки» открывает и запрос снаружи (общий поиск, settingsLaunch.ts).
export function useOverlays() {
  const [flags, set] = useOpenFlags();
  const [showSettings, setShowSettings] = useSettingsOpen();
  // Быстрое действие «+»/⌘K, открытое оверлеем (дневники, разбор, практики).
  const [quickAction, setQuickAction] = useState<OverlayQuickActionId | null>(null);
  const [celebrationStreak, setCelebrationStreak] = useState<number | null>(null);
  const [plansFocus, setPlansFocus] = useState<PlanFocus | null>(null); // план из общего поиска
  const [schemaAutoStartTest, setSchemaAutoStartTest] = useState(false);
  const [schemaInitialTab, setSchemaInitialTab] = useState<'needs'|'schemas'|'modes'>('needs');
  const [schemaHighlight, setSchemaHighlight] = useState<string | undefined>();
  const [trackerNeedId, setTrackerNeedId] = useState<string | null>(null);
  const [trackerTab, setTrackerTab] = useState<TrackerTab>('today');

  const open = new Set<OverlayId>(flags);
  if (showSettings) open.add('settings');
  if (quickAction !== null) open.add('quickAction');
  if (celebrationStreak !== null) open.add('celebration');
  const isOpen = (ids: readonly OverlayId[]) => ids.some((id) => open.has(id));

  // Трекер: без id — как был, с id — сразу на этой потребности (мост из «Записано» разбора).
  const openTracker = (needId?: string) => { setTrackerNeedId(needId ?? null); set.tracker(true); };

  // Один вход для «+» и палитры: трекер — своим флагом, остальное — оверлеем.
  const runQuickAction = (id: QuickActionId) => {
    if (id === 'tracker') { setTrackerNeedId(null); set.tracker(true); }
    else if (isOverlayQuickAction(id)) setQuickAction(id);
  };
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
    showTrackerOverlay: flags.has('tracker'), setShowTrackerOverlay: set.tracker,
    trackerNeedId, setTrackerNeedId,
    trackerTab, setTrackerTab,
    showDiaries: flags.has('diaries'), setShowDiaries: set.diaries,
    showChildhoodWheel: flags.has('childhoodWheel'), setShowChildhoodWheel: set.childhoodWheel,
    showTodayNote: flags.has('todayNote'), setShowTodayNote: set.todayNote,
    showTherapistDisclaimer: flags.has('therapistDisclaimer'), setShowTherapistDisclaimer: set.therapistDisclaimer,
    showSosCard: flags.has('sosCard'), setShowSosCard: set.sosCard,
    cmdOpen: flags.has('palette'), setCmdOpen: set.palette,
    celebrationStreak, setCelebrationStreak,
    quickAction, setQuickAction, runQuickAction, openSchema, openTracker,
  };
}
