// Общие части силуэтов страниц кабинета: шапка раздела и пустой раздел. Стили — cabinet-skeletons.css.
import type { ReactNode } from 'react';
import { Skeleton } from '../Skeleton';
import { shapeRows } from './shapeMemory';
import '../../styles/cabinet-skeletons.css';

/** Шапка страницы: тихая строка, заголовок шириной `w` и, если есть, строка счётчиков; высоты — у вида (`kind`). */
export const PageHead = ({ kind, w, sub }: { kind: 'clients' | 'today' | 'guide'; w: number | string; sub?: boolean }) => (
  <div className={`sks-ph sks-ph--${kind}${sub ? ' sks-ph--sub' : ''}`}>
    <Skeleton width={64} height={14} />
    <Skeleton className="sks-ph-title" width={w} height="auto" radius="var(--r-8)" />
    {sub && <Skeleton width={225} height={14} />}
    {sub && kind === 'clients' && <Skeleton className="sks-ph-add" width="auto" height={44} radius="var(--r-pill)" />}
  </div>
);

/** Ряд вкладок страницы: первая — капсулой, остальные — подписями. */
export const PageTabs = ({ first, rest }: { first: number; rest: number[] }) => (
  <div className="sks-tabs sks-tabs--page"><Skeleton width={first} height={44} radius="var(--r-pill)" />{rest.map((w) => <Skeleton key={w} width={w - 4} height={14} />)}</div>
);

/** Пустой раздел (paper/EmptyScene): рисунок, заголовок, строка и кнопка шириной `btn`; ниже — своё у экрана. */
export function EmptySkeleton({ btn, className, children }: { btn?: number; className?: string; children?: ReactNode }) {
  const [title] = shapeRows('emptyTitle', 0);
  const [text = 24] = shapeRows('emptyText', 0);
  return (
    <div className={className ? `sks-empty ${className}` : 'sks-empty'}>
      <div className="sks-empty-art"><Skeleton width={216} height={180} radius="var(--r-20)" style={{ transform: 'rotate(3deg)' }} /></div>
      <div className="sks-empty-title" style={{ minHeight: title }}><Skeleton width={280} height={32} radius="var(--r-8)" /></div>
      <div className="sks-empty-text" style={{ height: text }}><Skeleton width="100%" height={14} />{text > 30 && <Skeleton width="64%" height={14} />}</div>
      {btn && <Skeleton className="sks-empty-btn" width={btn} height={52} radius="var(--r-pill)" />}
      {children}
    </div>
  );
}
