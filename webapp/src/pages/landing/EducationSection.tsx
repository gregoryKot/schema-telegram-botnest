import React from 'react';
import { useReveal } from '../../components/landing-kit-hooks';
import { EDUCATION_GROUPS, type EducationItem } from './education';

function EducationRow({ item }: { item: EducationItem }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '72px 1fr', gap: '0 20px', padding: '18px 0', borderTop: '1px solid var(--line)' }}>
      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', paddingTop: 4, whiteSpace: 'nowrap' }}>{item.year}</span>
      <div>
        <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', margin: '0 0 4px' }}>{item.title}</p>
        <p style={{ fontSize: 13, color: 'var(--text-faint)', margin: 0, lineHeight: 1.6 }}>
          {item.placeUrl
            ? <a href={item.placeUrl} target="_blank" rel="noopener noreferrer"
                style={{ color: 'var(--accent)', textDecoration: 'none', borderBottom: '1px solid var(--accent-line)' }}>{item.place} ↗</a>
            : item.place}
          {' · '}{item.note}
        </p>
      </div>
    </div>
  );
}

export function EducationSection() {
  const ref = useReveal() as React.RefObject<HTMLElement>;
  return (
      <section id="education" ref={ref} className="reveal-section" style={{ borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', padding: '64px 40px' }}>
        <div className="edu-grid" style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--text-faint)', margin: '0 0 12px' }}>Образование</p>
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(26px, 3vw, 38px)', fontWeight: 400, color: 'var(--text)', margin: '0 0 18px', lineHeight: 1.2, letterSpacing: '-.01em' }}>
              Подготовка<br /><span style={{ fontStyle: 'italic' }}>и обучение</span>
            </h2>
            <p style={{ fontSize: 15, color: 'var(--text-sub)', lineHeight: 1.7, margin: 0, maxWidth: 290 }}>
              Учусь постоянно. Ниже – то, на что опираюсь в работе с вами.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Нативное раскрытие: работает с клавиатуры и без скрипта. */}
            {EDUCATION_GROUPS.map(group => (
              <details key={group.title} open={group.open} style={{ borderTop: '1px solid var(--line-strong)' }}>
                <summary style={{ minHeight: 44, padding: '14px 0', boxSizing: 'border-box', cursor: 'pointer', fontSize: 11, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--text-sub)' }}>
                  {group.title} · {group.items.length}
                </summary>
                {group.items.map(item => <EducationRow key={item.title} item={item} />)}
              </details>
            ))}
          </div>
        </div>
      </section>
  );
}
