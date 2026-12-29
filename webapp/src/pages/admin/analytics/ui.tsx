import type { ReactNode } from 'react';
import { LineTabs } from '../../../components/LineTabs';
import { card } from '../shared';
import { Skeleton } from '../../../components/Skeleton';

/** Одна строка вверху вкладки: что здесь видно. */
export function Hint({ children }: { children: ReactNode }) {
  return <p style={{ margin: '0 0 16px', font: 'var(--type-caption)', color: 'var(--text-sub)' }}>{children}</p>;
}

export function ErrorRetry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
      <span style={{ color: 'var(--accent-red)', font: 'var(--type-caption)' }}>{message}</span>
      <button type="button" className="ds-btn" onClick={onRetry}>Повторить</button>
    </div>
  );
}

export const EmptyNote = ({ children = 'Пока нет данных' }: { children?: ReactNode }) => (
  <p style={{ color: 'var(--text-sub)', font: 'var(--type-caption)', margin: '8px 0' }}>{children}</p>
);

export function Title({ children }: { children: ReactNode }) {
  return <h3 className="adm-h">{children}</h3>;
}

interface SubTabsProps<T extends string | number> {
  items: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}

/** Выбор внутри раздела — тихие вкладки; числовой id (период) идёт в них строкой. */
export function SubTabs<T extends string | number>({ items, value, onChange, label }: SubTabsProps<T>) {
  const pick = (id: string) => { const it = items.find((x) => String(x.id) === id); if (it) onChange(it.id); };
  return <LineTabs look="quiet" className="lt-quiet--mark" label={label} value={String(value)} onPick={pick} tabs={items.map((it) => ({ id: String(it.id), label: it.label }))} />;
}

/** Горизонтальная полоса: ширина — доля от максимума. */
export function Bar({ pct, muted }: { pct: number; muted?: boolean }) {
  return (
    <div aria-hidden style={{ height: 8, borderRadius: 'var(--r-4)', background: 'color-mix(in srgb, var(--text-sub) 14%, transparent)', overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', borderRadius: 'var(--r-4)', background: muted ? 'var(--line-strong)' : 'var(--accent)' }} />
    </div>
  );
}

/** Скелетон по форме: n карточек заданной высоты. */
export function CardsSkeleton({ count = 3, height = 120 }: { count?: number; height?: number }) {
  return (
    <div aria-hidden className="u-col12">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} height={height} radius={24} />)}
    </div>
  );
}
