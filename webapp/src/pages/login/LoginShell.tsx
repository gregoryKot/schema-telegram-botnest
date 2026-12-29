import { lazy, Suspense, type ReactNode } from 'react';
import { AuthShell } from './AuthShell';

// Сцена — своим чанком: рамка `.al-scene` держит пропорцию холста, вёрстка не прыгает.
const SceneEntry = lazy(() => import('../../components/art/SceneEntry'));

// Оболочка экрана входа: лист персика со сценой SceneEntry и слоганом, форма — `children`.
// Обращения к читателю нет: формы ты/вы ещё нет. `inDialog` — окно первого входа, без слогана.
export function LoginShell({ children, inDialog = false }: { children: ReactNode; inDialog?: boolean }) {
  return (
    <AuthShell hue={45} inDialog={inDialog} className={inDialog ? 'fe-root' : undefined}
      art={<div className="al-scene"><Suspense fallback={null}><SceneEntry /></Suspense></div>}
      pitch={!inDialog && (
        <>
          <h2 className="al-slogan">
            От «что со мной не так» к «какая схема включилась»
          </h2>
          <p className="al-lead">Инструмент схема-терапии для работы с мыслями, эмоциями и паттернами</p>
        </>
      )}
    >
      {children}
    </AuthShell>
  );
}
