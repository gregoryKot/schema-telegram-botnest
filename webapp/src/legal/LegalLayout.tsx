// Разметка юридических документов: политика (`pages/PrivacyPage.tsx`) и оферта (`pages/OfferPage.tsx`).
// До 2026-11 у каждой страницы была своя копия этих компонентов, и обе страницы были шире экрана телефона:
// таблица реквизитов держала колонку подписи в 220px, а длинные неразрывные значения (почта, адреса, имена
// файлов cookie) раздвигали сетку — при 390px `scrollWidth` был 482. Поэтому колонка подписи сжимается до доли
// ширины, а обе ячейки переносят слово где угодно (`minWidth: 0` + `overflowWrap`); заголовок и поля страницы
// тоже ужимаются на узком экране. Замер в настоящем браузере — `e2e-browser/public-pages.spec.ts`.
// Doc ставит оглавление по главам (LegalToc, b28; вид — styles/legal.css).
import type { CSSProperties, ReactNode } from 'react';
import { TABLE_ROW_COLUMNS } from './legalStyles';
import { LegalToc } from './LegalToc';
import { chapterId, tocFromChapters } from './LegalTocModel';

export function Doc({ children }: { children: ReactNode }) {
  return <div className="lg-doc"><LegalToc items={tocFromChapters(children)} /><div className="lg-chapters">{children}</div></div>;
}

export function Chapter({ n, title, id, children }: { n: string; title: string; id?: string; children: ReactNode }) {
  return (
    <section id={chapterId(n, id)} className="lg-chapter">
      <h2 className="lg-h2" style={{ fontFamily: 'var(--serif)', fontSize: '1.375rem', fontWeight: 400, color: 'var(--text)', margin: '0 0 20px', letterSpacing: '-.01em', paddingBottom: 12, borderBottom: '1px solid var(--line)' }}>
        <span style={{ color: 'var(--accent)', marginRight: 10, fontSize: '0.875rem', fontFamily: 'inherit', fontStyle: 'normal' }}>{n}.</span>{title}
      </h2>
      <div className="u-col12">{children}</div>
    </section>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p style={{ fontSize: '0.9375rem', color: 'var(--text-sub)', lineHeight: 1.8, margin: 0 }}>{children}</p>;
}

export function Ul({ items }: { items: string[] }) {
  return (
    <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map((item, i) => (
        <li key={i} style={{ fontSize: '0.9375rem', color: 'var(--text-sub)', lineHeight: 1.7 }}>{item}</li>
      ))}
    </ul>
  );
}

// hyphens — перенос по слогам («персо-нальных»), anywhere — только неразрывное (почта, cookie).
const cellWrap: CSSProperties = { minWidth: 0, overflowWrap: 'anywhere', hyphens: 'auto', padding: '12px 0' };

export function Table({ rows }: { rows: [string, string][] }) {
  return (
    <div style={{ borderBottom: '1px solid var(--paper-sunk)' }}>
      {rows.map(([label, value], i) => (
        <div key={i} data-testid="legal-table-row" style={{
          display: 'grid', gridTemplateColumns: TABLE_ROW_COLUMNS, columnGap: 16, borderTop: '1px solid var(--paper-sunk)',
        }}>
          <div style={{ ...cellWrap, fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-faint)' }}>{label}</div>
          <div style={{ ...cellWrap, fontSize: '0.875rem', color: 'var(--text-sub)', lineHeight: 1.6 }}>{value}</div>
        </div>
      ))}
    </div>
  );
}
