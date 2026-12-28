import type { ReactNode } from 'react';
import { haptic } from '../../haptic';
import type { TrackerSummary } from './todayFeedModel';
import { HomeSquare } from './HomeSquare';
import { TrackerBlock } from './TrackerBlock';

interface Props {
  ratings: Record<string, number>;
  tracker: TrackerSummary;
  trackerMeta: string;
  caseMeta: string;
  diaryMeta: string | null; // null — грузятся: плашка-скелетон
  onTracker: () => void;
  onCase: () => void;
  onDiary: () => void;
  task?: ReactNode; // карточка задания терапевта
  path?: ReactNode; // карточка «Мой путь» над трекером
  nextCase?: boolean; // следующий шаг пути — разбор
  firstEver?: boolean | null; // отметок ещё не было; null — пока неизвестно
}

// Бумажные плитки главной (референс владельца 2026-11-04, styles/paper.css); вид квадратов — ENTITY_LOOK.
// Компьютер — разворот (client-today.css); с заданием терапевта — карточка сверху (today-task.css).
export function HomeTiles({ ratings, tracker, trackerMeta, caseMeta, diaryMeta, onTracker, onCase, onDiary, task, path, nextCase, firstEver }: Props) {
  const tap = (fn: () => void) => () => { haptic.tap(); fn(); };
  return (
    <div className={'ct-home' + (task ? ' ct-home--task' : '') + (path ? ' ct-home--path' : '')}>
      {task}
      {path}
      <TrackerBlock ratings={ratings} tracker={tracker} meta={trackerMeta} onClick={tap(onTracker)} compact={!!task} firstEver={firstEver} />
      <div className="pp-squares ct-squares">
        <HomeSquare entity="case" title="Что случилось" text={task ? undefined : nextCase ? 'Разобрать трудный момент.' : 'Разобрать то, что задело.'} meta={caseMeta} onClick={tap(onCase)} next={nextCase} />
        <HomeSquare entity="diary" title="Дневник" text={task ? undefined : 'Оставить здесь то, что на уме.'} meta={diaryMeta} onClick={tap(onDiary)} />
      </div>
    </div>
  );
}
