import { useState } from 'react';
import type { UserTask } from '../../api';
import { idleRun, type TaskRun } from './taskRun';

interface Flags { tracker: (on: boolean) => void; childhoodWheel: (on: boolean) => void }

// Трекер и «колесо» рисует AppShell, вне узла заданий: задание идёт вместе с флагом.
// Закрытие и обычное открытие его сбрасывают — иначе название осталось бы на чужом экране.
export function useTaskOverlays(set: Flags, setNeedId: (id: string | null) => void) {
  const [trackerRun, setTrackerRun] = useState<TaskRun | null>(null);
  const [wheelRun, setWheelRun] = useState<TaskRun | null>(null);
  // Сеттеры стабильны: эффекты AppShell держат их без deps.
  const [setShowTrackerOverlay] = useState(() => (on: boolean) => { if (!on) setTrackerRun(null); set.tracker(on); });
  const [setShowChildhoodWheel] = useState(() => (on: boolean) => { if (!on) setWheelRun(null); set.childhoodWheel(on); });
  // Трекер: без id — как был, с id — сразу на этой потребности (мост из «Записано» разбора).
  const openTracker = (needId?: string) => { setTrackerRun(null); setNeedId(needId ?? null); set.tracker(true); };
  const openTrackerTask = (task?: UserTask) => { openTracker(); setTrackerRun(task ? idleRun(task) : null); };
  const openChildhoodWheel = (task?: UserTask) => { setWheelRun(task ? idleRun(task) : null); set.childhoodWheel(true); };
  return { trackerRun, wheelRun, setShowTrackerOverlay, setShowChildhoodWheel, openTracker, openTrackerTask, openChildhoodWheel };
}
