import { Suspense } from 'react';
import { BeliefCheckEx, SchemaEx, ModeEx, LetterEx, SafePlaceEx, WarmWordsEx, PhraseCheckEx, SchemaFlashcard, YSQTestSheet, QuickEntrySheet } from './exerciseChunks';
import { ExScreenSkeleton } from '../../components/exercises/ExScreen';
import { ExBackLabelContext, EX_BACK_DEFAULT } from '../../components/exercises/exBackLabel';
import type { OpenExercise } from './useTaskLauncher';
import { TaskRunContext, type TaskRun } from '../../components/taskRun/taskRun';
import { notifyTasksChanged } from '../../../../shared/src/tasks/tasksChanged';
import { exerciseHue, exerciseSpread } from './exerciseHue';

// Упражнения поверх экрана — один набор на «Сегодня» и «Практику». Каждое упражнение само полноэкранное и
// само держит «Назад» через useHistorySheet; onComplete зовётся при сохранении, закрывает лист пользователь
// (экран «Готово» остаётся видимым). Силуэт на время загрузки чанка — на бумаге упражнения.
export function TaskExerciseHost({ open, run = null, onBack, onComplete, onSaveFailed, onOpenTracker, onOpenExercise, backLabel = EX_BACK_DEFAULT }: {
  open: OpenExercise | null;
  /** Задание, из которого открыто; null — из библиотеки или меню. */
  run?: TaskRun | null;
  onSaveFailed?: (retry: () => void) => void;
  onBack: () => void;
  onComplete: () => void;
  onOpenTracker: () => void;
  onOpenExercise?: (ex: OpenExercise) => void;
  /** Подпись «Назад» в шапке упражнения: с «Сегодня» — просто «Назад» (QA 2026-11, A-М10). */
  backLabel?: string;
}) {
  if (!open) return null;
  return (
    <TaskRunContext.Provider value={run}>
    <ExBackLabelContext.Provider value={backLabel}>
    <Suspense fallback={<ExScreenSkeleton onBack={onBack} hue={exerciseHue(open)} spread={exerciseSpread(open)} />}>
      {open.ex === 'belief' && <BeliefCheckEx onBack={onBack} onComplete={onComplete} onOpenSchemaCard={onOpenExercise && (() => onOpenExercise({ ex: 'schema' }))} />}
      {open.ex === 'schema' && <SchemaEx onBack={onBack} initialSchemaId={open.id} onComplete={onComplete} />}
      {open.ex === 'mode' && <ModeEx onBack={onBack} initialModeId={open.id} onComplete={onComplete} />}
      {open.ex === 'letter' && <LetterEx onBack={onBack} onComplete={onComplete} />}
      {open.ex === 'safe' && <SafePlaceEx onBack={onBack} onComplete={onComplete} />}
      {open.ex === 'warm' && <WarmWordsEx onBack={onBack} onOpenModeCard={onOpenExercise && (() => onOpenExercise({ ex: 'mode' }))} />}
      {open.ex === 'phrase' && <PhraseCheckEx onBack={onBack} onComplete={onComplete} />}
      {open.ex === 'flashcard' && <SchemaFlashcard onClose={onBack} onOpenTracker={() => onOpenTracker()} onComplete={onComplete} onSaveFailed={onSaveFailed} fromTask={run !== null} />}
      {open.ex === 'ysq' && <YSQTestSheet onClose={onBack} autoResume />}
      {open.ex === 'diary' && <QuickEntrySheet onClose={onBack} onSaved={notifyTasksChanged} initialTag={open.tag} />}
    </Suspense>
    </ExBackLabelContext.Provider>
    </TaskRunContext.Provider>
  );
}
