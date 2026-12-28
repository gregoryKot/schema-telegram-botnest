import { lazy } from 'react';

// Листы пути открываются по тапу из нескольких мест (и друг из друга) — ленивые ссылки одни на всех.
export const PathScreen = lazy(() => import('./PathScreen').then((m) => ({ default: m.PathScreen })));
export const PlanSheet = lazy(() => import('./PlanScreen').then((m) => ({ default: m.PlanSheet })));
