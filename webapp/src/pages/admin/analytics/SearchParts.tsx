import type { ReactNode } from 'react';
import type { Trend } from './searchSummaryView';
import { eb, faint } from './searchStyles';

// Общие куски вкладки «Поиск и роботы»: секция с линией, свёртка, плашка, тренд, стили таблиц.

export function Section({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <section style={{ padding: first ? '0 0 18px' : '18px 0', borderTop: first ? 'none' : '1px solid var(--line)' }}>
      <p style={eb}>{title}</p>
      {children}
    </section>
  );
}

/** Свёртка: тап-цель ≥44, раскрывается нажатием (не только наведением). */
export function Fold({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details style={{ borderBlock: '1px solid var(--line)', marginTop: 10 }}>
      <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', fontSize: '0.875rem', color: 'var(--text-sub)' }}>
        {label}<span aria-hidden>▾</span>
      </summary>
      <div style={{ padding: '6px 0 12px' }}>{children}</div>
    </details>
  );
}

/** Плашка-предупреждение: красная рамка, текст обычным цветом. */
export function Plate({ children }: { children: ReactNode }) {
  return (
    <div role="alert" style={{
      display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', marginTop: 12, fontSize: '0.875rem', color: 'var(--text)',
      border: '1px solid color-mix(in srgb, var(--accent-red) 40%, transparent)', borderRadius: 'var(--r-12)',
    }}>
      <span aria-hidden style={{ color: 'var(--accent-red)', fontWeight: 700 }}>!</span>
      <span>{children}</span>
    </div>
  );
}

const TREND_COLOR = { up: 'var(--accent-green)', down: 'var(--accent-red)', flat: 'var(--text-sub)' };

export function TrendText({ t }: { t: Trend }) {
  return <span style={{ color: TREND_COLOR[t.kind], fontWeight: 600 }}>{t.sign} {t.text}</span>;
}

export const NoData = ({ text = 'нет данных' }: { text?: string }) => (
  <span style={{ ...faint, fontStyle: 'italic' }}>{text}</span>
);
