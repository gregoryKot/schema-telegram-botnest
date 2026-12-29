import { lazy, Suspense, type ReactNode } from 'react';
import { AuthShell } from '../login/AuthShell';
import '../../styles/auth-account.css';

// Сцена — своим чанком: рамка `.al-scene` держит пропорцию холста, вёрстка не прыгает, когда рисунок догрузится.
const SceneMerge = lazy(() => import('../../components/art/SceneMerge'));

// Экран-решение /link и /account/merge: оболочка входа со сценой SceneMerge. Обращений к читателю
// не содержит: тексты передаёт страница.
export function MergeSpread({ children }: { children: ReactNode }) {
  return (
    <AuthShell hue={240} className="am-root" art={<div className="al-scene"><Suspense fallback={null}><SceneMerge hue={240} /></Suspense></div>}>
      {children}
    </AuthShell>
  );
}
