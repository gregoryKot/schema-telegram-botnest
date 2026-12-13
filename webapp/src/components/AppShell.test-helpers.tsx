// Общий сетап для тестов AppShell.tsx. Реальные секции/оверлеи (свои API-вызовы,
// xyflow, canvas) уже покрыты собственными тестами — мокаем каждую заглушкой-
// кнопочницей, чтобы тест видел логику самого AppShell, а не чужую. Типы
// пропов берём через `ComponentProps` (type-only, не тянет модуль в рантайме).
import { vi } from 'vitest';
import type { ComponentProps } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from './AppShell';
import { useEntryFlowsDone } from './appShell/entryQueue';

import type { TodaySection as TodaySectionT } from '../sections/TodaySection';
import type { MoreSection as MoreSectionT } from '../sections/MoreSection';
import type { DiarySection as DiarySectionT } from '../sections/DiarySection';
import type { SchemasSection as SchemasSectionT } from '../sections/SchemasSection';
import type { ProfileSection as ProfileSectionT } from '../sections/ProfileSection';
import type { PracticeSection as PracticeSectionT } from '../sections/PracticeSection';
import type { TherapistTodaySection as TherapistTodaySectionT } from '../sections/TherapistTodaySection';
import type { TrackerOverlay as TrackerOverlayT } from './TrackerOverlay';
import type { HistorySheet as HistorySheetT } from './HistorySheet';
import type { SettingsSheet as SettingsSheetT } from './SettingsSheet';
import type { PracticesScreen as PracticesScreenT } from './PracticesScreen';
import type { PlansScreen as PlansScreenT } from './PlansScreen';
import type { SchemaInfoSheet as SchemaInfoSheetT } from './SchemaInfoSheet';
import type { TherapistClientSheet as TherapistClientSheetT } from './TherapistClientSheet';
import type { TherapistPrivacyDisclaimer as TherapistPrivacyDisclaimerT } from './TherapistPrivacyDisclaimer';
import type { NoteSheet as NoteSheetT } from './NoteSheet';
import type { Celebration as CelebrationT } from './Celebration';
import type { TaskCreateSheet as TaskCreateSheetT } from './TaskCreateSheet';
import type { CommandPalette as CommandPaletteT } from './CommandPalette';
import type { SchemaFlashcard as SchemaFlashcardT } from './SchemaFlashcard';
import type { ChildhoodWheelEx as ChildhoodWheelExT } from './exercises/ChildhoodWheelEx';

/** Заглушка мокнутого экрана: кнопка на каждый колбэк из `map`, плюс
 *  опциональный JSON-дамп `state` — read-after-write/парное состояние,
 *  которое тест обязан сверить целиком, а не только «колбэк вызван». */
function Btns({ testid, map, state }: { testid: string; map: Record<string, () => void>; state?: unknown }) {
  return (
    <div data-testid={testid}>
      {state !== undefined && <div data-testid={`${testid}-state`}>{JSON.stringify(state)}</div>}
      {Object.entries(map).map(([k, fn]) => (
        <button key={k} data-testid={`${testid}-${k}`} onClick={fn}>{k}</button>
      ))}
    </div>
  );
}

vi.mock('../auth/authContext', () => ({ useAuth: () => ({ logout: mockLogout }) }));
export const mockLogout = vi.fn();

// state — конец очереди входов (EntryFlows): по нему секция открывает автопоказы.
vi.mock('../sections/TodaySection', () => ({
  TodaySection: (p: ComponentProps<typeof TodaySectionT>) => (
    <Btns testid="today-section" state={{ entryDone: useEntryFlowsDone() }} map={{
      tracker: () => p.onOpenTracker(), search: () => p.onSearch?.(),
      schema: () => p.onOpenSchema({ startTest: true, tab: 'schemas', highlight: 'abandonment' }),
    }} />
  ),
}));
vi.mock('../sections/MoreSection', () => ({
  MoreSection: (p: ComponentProps<typeof MoreSectionT>) => (
    <Btns testid="more-section" state={{ userRole: p.userRole ?? null }} map={{
      cabinet: () => p.onOpenTherapistCabinet?.(),
      toPractice: () => p.onNavigate('practice'),
      navigate: () => p.onNavigate('diary'),
      test: () => p.onOpenSchema({ startTest: true }),
      advanced: () => p.onOpenAdvanced(),
      tracker: () => p.onOpenTracker(), diaries: () => p.onOpenDiaries(), childhood: () => p.onOpenChildhoodWheel(),
    }} />
  ),
}));
vi.mock('../sections/DiarySection', () => ({
  DiarySection: (p: ComponentProps<typeof DiarySectionT>) => <Btns testid="diary-section" map={{ history: () => p?.onOpenTrackerHistory?.() }} />,
}));
vi.mock('../sections/SchemasSection', () => ({
  SchemasSection: (p: ComponentProps<typeof SchemasSectionT>) => (
    <Btns testid="schemas-section" map={{
      schema: () => p.onOpenSchema({ tab: 'modes' }),
      childhood: () => p.onOpenChildhoodWheel?.(),
    }} />
  ),
}));
vi.mock('../sections/ProfileSection', () => ({
  ProfileSection: (p: ComponentProps<typeof ProfileSectionT>) => (
    <Btns testid="profile-section" map={{
      settings: () => p.onOpenSettings?.(),
      tracker: () => p.onOpenTracker?.(),
    }} />
  ),
}));
vi.mock('../sections/PracticeSection', () => ({
  PracticeSection: (p: ComponentProps<typeof PracticeSectionT>) => (
    <Btns testid="practice-section" state={p.refreshKey} map={{
      childhood: () => p.onOpenChildhoodWheel(),
      practices: () => p.onOpenPractices(),
      plans: () => p.onOpenPlans(),
      tracker: () => p.onOpenTracker(),
      diaries: () => p.onOpenDiaries(),
      schema: () => p.onOpenSchema?.({ startTest: true }),
      tasksChanged: () => p.onTasksChanged?.(),
    }} />
  ),
}));
vi.mock('../sections/TherapistTodaySection', () => ({
  TherapistTodaySection: (p: ComponentProps<typeof TherapistTodaySectionT>) => (
    <Btns testid="therapist-today-section" map={{ openClient: () => p.onOpenClient('abcdefgh') }} />
  ),
}));

vi.mock('./TrackerOverlay', () => ({
  TrackerOverlay: (p: ComponentProps<typeof TrackerOverlayT>) => (
    <Btns testid="tracker-overlay" state={{ attachmentRating: p.ratings.attachment ?? null }} map={{
      close: () => p.onClose(),
      change: () => p.onChange('attachment', 5), revert: () => p.onChange('attachment', 0), // revert — откат отклонённой оценки
      saveWithStreak: () => p.onSaved('attachment', { currentStreak: 3, longestStreak: 3, totalDays: 6, todayDone: true, weekDots: [] }),
      saveNoStreak: () => p.onSaved('attachment', { currentStreak: 0, longestStreak: 2, totalDays: 1, todayDone: true, weekDots: [] }),
      note: () => p.onOpenNote?.(),
      openHistory: () => p.onOpenHistory?.(),
    }} />
  ),
}));
vi.mock('./HistorySheet', () => ({
  HistorySheet: (p: ComponentProps<typeof HistorySheetT>) => (
    <Btns testid="history-sheet" state={{ historyLoading: p.historyLoading, historyLen: p.history.length, pendingPlanIds: p.pendingPlans.map(pl => pl.id) }} map={{
      close: () => p.onClose(),
      tracker: () => p.onOpenTracker(),
      schemas: () => p.onOpenSchemas(),
      childhood: () => p.onOpenChildhoodWheel(),
      dismissPlan: () => p.onDismissPlan(1),
      refreshed: () => p.onHistoryRefreshed([{ date: '2026-01-01', ratings: {} }]),
    }} />
  ),
}));
vi.mock('./DiariesOverlay', () => ({ DiariesOverlay: (p: { onClose: () => void }) => (
  <Btns testid="diaries-overlay" map={{ close: () => p.onClose() }} />
) }));
vi.mock('./SettingsSheet', () => ({
  SettingsSheet: (p: ComponentProps<typeof SettingsSheetT>) => (
    <Btns testid="settings-sheet" map={{
      close: () => p.onClose(),
      cabinet: () => p.onOpenTherapistCabinet?.(),
      setTherapist: () => p.onSetTherapistMode?.(true),
      resign: () => { void p.onResignTherapist?.(); },
    }} />
  ),
}));
vi.mock('./PracticesScreen', () => ({
  PracticesScreen: (p: ComponentProps<typeof PracticesScreenT>) => (
    <Btns testid="practices-screen" map={{ close: () => p.onClose(), tracker: () => p.onOpenTracker?.() }} />
  ),
}));
vi.mock('./PlansScreen', () => ({
  PlansScreen: (p: ComponentProps<typeof PlansScreenT>) => (
    <Btns testid="plans-screen" map={{ close: () => p.onClose(), tracker: () => p.onOpenTracker?.() }} />
  ),
}));
vi.mock('./SchemaInfoSheet', () => ({
  // state — три пропа, которые AppShell выставляет тремя setState (правило №4).
  SchemaInfoSheet: (p: ComponentProps<typeof SchemaInfoSheetT>) => (
    <Btns testid="schema-info-sheet" state={{ autoStartTest: p.autoStartTest ?? false, initialTab: p.initialTab, highlightSchema: p.highlightSchema ?? null }} map={{
      close: () => p.onClose(),
    }} />
  ),
}));
vi.mock('./exercises/ChildhoodWheelEx', () => ({
  ChildhoodWheelEx: (p: ComponentProps<typeof ChildhoodWheelExT>) => (
    <Btns testid="childhood-wheel" map={{ back: () => p.onBack(), saved: () => p.onSaved?.({ safety: 5 }) }} />
  ),
}));
vi.mock('./TherapistClientSheet', () => ({
  // state (view/openClientRef) — routing-состояние кабинета, а не только «URL куда-то поменялся».
  TherapistClientSheet: (p: ComponentProps<typeof TherapistClientSheetT>) => (
    <Btns testid="therapist-client-sheet" state={{ view: p.view, openClientRef: p.openClientRef }} map={{
      close: () => p.onClose(),
      toList: () => p.onViewChange('list'),
      openClient: () => p.onOpenClient?.('qrspnmkj'),
      clients: () => p.onClientsChange?.([{ telegramId: 1, urlCode: 'abcdefgh', name: 'А', clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null, recentIndexHistory: [], relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null, meetingDays: [], schemaIds: [] }]),
    }} />
  ),
}));
vi.mock('./TherapistPrivacyDisclaimer', () => ({
  TherapistPrivacyDisclaimer: (p: ComponentProps<typeof TherapistPrivacyDisclaimerT>) => (
    <Btns testid="therapist-disclaimer" map={{ done: () => p.onDone() }} />
  ),
}));
vi.mock('./NoteSheet', () => ({
  NoteSheet: (p: ComponentProps<typeof NoteSheetT>) => (
    <Btns testid="note-sheet" map={{ close: () => p.onClose() }} />
  ),
}));
vi.mock('./Celebration', () => ({
  Celebration: (p: ComponentProps<typeof CelebrationT>) => (
    <Btns testid={`celebration-streak-${p.streak}`} state={{ ratings: p.ratings ?? null }} map={{ done: () => p.onDone() }} />
  ),
}));
vi.mock('./TaskCreateSheet', () => ({
  TaskCreateSheet: (p: ComponentProps<typeof TaskCreateSheetT>) => (
    <Btns testid="task-create-sheet" map={{ close: () => p.onClose(), created: () => p.onCreated({} as Parameters<typeof p.onCreated>[0]) }} />
  ),
}));
vi.mock('./CommandPalette', () => ({
  CommandPalette: (p: ComponentProps<typeof CommandPaletteT>) => (
    <Btns testid="command-palette" map={{
      close: () => p.onClose(),
      navigateDiary: () => p.onNavigate('diary'),
      toggleMode: () => p.onToggleMode?.(),
      openClient: () => p.onOpenClient?.('abcdefgh'),
      quickTracker: () => p.onQuickAction?.('tracker'),
    }} />
  ),
}));
vi.mock('./SchemaFlashcard', () => ({
  SchemaFlashcard: (p: ComponentProps<typeof SchemaFlashcardT>) => (
    <Btns testid="sos-card" map={{ close: () => p.onClose(), tracker: () => p.onOpenTracker?.() }} />
  ),
}));
vi.mock('./DonateNudge', () => ({ DonateNudge: () => null }));

// Дефолтные резолвы api — покрывают все вызовы начального эффекта AppShell; переопределяются через
// mockResolvedValueOnce в тестах. vi.mock обязан быть на верхнем уровне (не в функции) — иначе попадёт
// под hoisting позже статического `import { AppShell }` и подтянется настоящий '../api'.
vi.mock('../api', () => ({
  api: {
    init: vi.fn().mockResolvedValue(undefined),
    recordActivity: vi.fn().mockResolvedValue(undefined),
    flushOutbox: vi.fn().mockResolvedValue(undefined),
    getDisclaimer: vi.fn().mockResolvedValue({ accepted: true }),
    getSettings: vi.fn().mockResolvedValue({ addressForm: 'ty' }), // вопрос «ты/вы» в EntryFlows не всплывает
    acceptDisclaimer: vi.fn().mockResolvedValue(undefined),
    needs: vi.fn().mockResolvedValue([]),
    ratings: vi.fn().mockResolvedValue({}),
    getPendingPlans: vi.fn().mockResolvedValue([]),
    getChildhoodRatings: vi.fn().mockResolvedValue({}),
    getYsqProgress: vi.fn().mockResolvedValue(null),
    getYsqResult: vi.fn().mockResolvedValue(null),
    getProfile: vi.fn().mockResolvedValue({ role: 'CLIENT', name: null, mySchemaIds: [] }),
    getTherapyClients: vi.fn().mockResolvedValue([]),
    getTherapyRelation: vi.fn().mockResolvedValue(null),
    getUserFlags: vi.fn().mockResolvedValue({}),
    setTherapistView: vi.fn().mockResolvedValue({ ok: true }),
    resignTherapist: vi.fn().mockResolvedValue(undefined),
    history: vi.fn().mockResolvedValue([]),
    getTasks: vi.fn().mockResolvedValue([]), // счётчик новых заданий у «Ещё» (MobileNav, Sidebar)
    trackEvent: vi.fn(),
  }, reportClientError: vi.fn(),
}));

/** Маршруты повторяют схему App.tsx — useParams(':clientId') читает параметр
 *  только когда путь совпал с описанным Route, поэтому он обязателен. */
export function renderAppShell(initialPath = '/today') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/today" element={<AppShell />} />
        <Route path="/diary" element={<AppShell />} />
        <Route path="/schemas" element={<AppShell />} />
        <Route path="/profile" element={<AppShell />} />
        <Route path="/practice" element={<AppShell />} />
        <Route path="/cabinet" element={<AppShell />} />
        {['/cabinet/:clientId', '/cabinet/:clientId/:tab'].map((p) => <Route key={p} path={p} element={<AppShell />} />)}
        <Route path="*" element={<AppShell />} />
      </Routes>
    </MemoryRouter>,
  );
}
