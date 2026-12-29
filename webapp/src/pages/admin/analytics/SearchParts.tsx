import type { ReactNode } from 'react';
import type { Trend } from './searchSummaryView';
import { PaperAlert } from '../../../components/paper/PaperAlert';
import { card } from '../shared';
import { faint } from './searchStyles';

// Общие куски вкладки «Поиск и роботы»: плитка-секция, свёртка, плашка, тренд, стили таблиц.

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={card}>
      <h2 className="adm-h">{title}</h2>
      {children}
    </section>
  );
}

/** Свёртка: тап-цель ≥44, раскрывается нажатием (не только наведением). */
export function Fold({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details style={{ borderTop: '1px solid var(--line)', marginTop: 12 }}>
      <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', font: 'var(--type-caption)', color: 'var(--text-sub)' }}>
        {label}<span aria-hidden>▾</span>
      </summary>
      <div style={{ padding: '6px 0 12px' }}>{children}</div>
    </details>
  );
}

/** Плашка-предупреждение — общая PaperAlert. */
export function Plate({ children }: { children: ReactNode }) {
  return <PaperAlert className="adm-alert" title={children} />;
}

const TREND_COLOR = { up: 'var(--accent-green)', down: 'var(--accent-red)', flat: 'var(--text-sub)' };

export function TrendText({ t }: { t: Trend }) {
  return <span style={{ color: TREND_COLOR[t.kind], fontWeight: 600 }}>{t.sign} {t.text}</span>;
}

export const NoData = ({ text = 'нет данных' }: { text?: string }) => (
  <span style={faint}>{text}</span>
);
