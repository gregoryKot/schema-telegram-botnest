// Подвал завершённой быстрой практики «Здесь и сейчас»: счётчик прохождений +
// кнопка «Поделиться». Общий для трёх практик (правило «одна механика — один
// компонент») — QuickPracticeFlow кладёт его в doneExtra пошагового листа,
// BreathingCard показывает внизу своего листа (у дыхания нет done-экрана).
// Вёрстка мини-аппа; у сайта своя — PracticeDoneFooterSite (инъекцией, чтобы
// площадка не тянула чужую вёрстку в бандл).
import { useEffect } from 'react';
import { pluralRu } from '../utils/pluralRu';

export interface PracticeDoneFooterProps {
  count: number | null;
  onShare: () => void;
  /** Зовётся один раз при показе — record прохождения (read-after-write). */
  onShown?: () => void;
}

export function PracticeDoneFooter({
  count,
  onShare,
  onShown,
}: PracticeDoneFooterProps) {
  useEffect(() => {
    // Записываем прохождение ровно один раз при появлении подвала —
    // повторные маунты в рамках открытой практики гасит сам useQuickPractice.
    onShown?.();
  }, [onShown]);

  return (
    <div
      style={{
        marginTop: 14,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 'var(--space-8)',
      }}
    >
      {count != null && count > 0 && (
        // Безличная формулировка (правило CLAUDE.md об обращении): вилки по
        // роду в проекте нет («проходил»/«проходила» пришлось бы разводить),
        // поэтому фраза не зависит ни от формы обращения, ни от рода.
        <div className="u-sub12">
          Пройдено уже {count} {pluralRu(count, 'раз', 'раза', 'раз')}
        </div>
      )}
      <button
        className="ds-btn ds-btn--secondary"
        onClick={onShare}
      >
        Поделиться
      </button>
    </div>
  );
}
