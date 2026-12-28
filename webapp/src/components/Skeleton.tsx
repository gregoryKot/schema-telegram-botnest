// Скелетоны загрузки (правило CLAUDE.md: плейсхолдер ПО ФОРМЕ контента, а не
// спиннер). Примитив для webapp; шиммер глушится глобальным reduced-motion блоком index.css.
import type { CSSProperties } from 'react';

type SkeletonProps = { width?: number | string; height?: number | string; radius?: number | string; style?: CSSProperties; className?: string };

/** Крупный силуэт диктор называет одним словом, плашки внутри для него скрыты (WCAG 1.1.1). */
const LOADING = { role: 'img', 'aria-label': 'Загрузка' } as const;

/** Плашка. className — форма из CSS по точкам перелома: с height="auto" — пропорция, как у обложки статьи. */
export function Skeleton({ width = '100%', height = 14, radius = 8, style, className }: SkeletonProps) {
  return <div className={className ? `skel ${className}` : 'skel'} aria-hidden style={{ width, height, borderRadius: radius, ...style }} />;
}

/** Строки текста: по плашке высотой кегля на строку, ширина — длина строки (последняя у абзаца короче). */
export function SkeletonLines({ widths, height = 12, gap = 10 }: { widths: (number | string)[]; height?: number; gap?: number }) {
  return (
    <div aria-hidden style={{ display: 'flex', flexDirection: 'column', gap }}>
      {widths.map((w, i) => <Skeleton key={i} width={w} height={height} />)}
    </div>
  );
}

/**
 * Силуэт раздела без своего (ShellSkeletons.tsx — «Сегодня», «Ещё», кабинет): шапка страницы, лист
 * без оттенка и строки списка (чужая бумага мигала бы до экрана). Силуэт по форме, а не крутилка. На всю
 * ширину колонки (.sks-screen, index.css): в flex-ряду canvas он схлопывался в узкие пилюли (2026-11).
 */
export function ScreenSkeleton() {
  return (
    <div {...LOADING} className="ds-page sks-screen">
      <div className="sks-head"><Skeleton width={120} height={12} /><Skeleton width="55%" height={34} radius="var(--r-8)" /></div>
      <div className="sks-sheet sks-sheet--plain"><Skeleton width="45%" height={20} /><Skeleton width="80%" height={12} /></div>
      <SkeletonList rows={3} height={64} />
    </div>
  );
}

/** Карточка-силуэт: строка-заголовок + строки текста, размеры под контент. */
export function SkeletonCard({
  height = 120,
  radius = 16,
  style,
}: {
  height?: number;
  radius?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      {...LOADING}
      style={{
        height,
        borderRadius: radius,
        border: '1px solid var(--line)',
        padding: '24px 20px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-12)',
        ...style,
      }}
    >
      <Skeleton width="55%" height={18} />
      <Skeleton width="90%" height={12} />
      <Skeleton width="70%" height={12} />
    </div>
  );
}

/** Список плоских плашек одной высоты — без рамки/строк (в отличие от
 * SkeletonCard), для списков строк-элементов (лента, практики). Собран
 * напрямую из Skeleton, а не из SkeletonCard: тот тяжелее (рамка +
 * внутренние строки). */
export function SkeletonList({
  rows = 4,
  height = 72,
  radius = 16,
  gap = 10,
}: {
  rows?: number;
  height?: number;
  radius?: number | string;
  gap?: number;
}) {
  return (
    <div {...LOADING} style={{ display: 'flex', flexDirection: 'column', gap }}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} height={height} radius={radius} />
      ))}
    </div>
  );
}
