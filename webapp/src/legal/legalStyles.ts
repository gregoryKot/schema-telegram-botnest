// Стили юридических страниц (`pages/PrivacyPage.tsx`, `pages/OfferPage.tsx`);
// компоненты разметки — `LegalLayout.tsx`. Отдельный файл: модуль компонентов
// экспортирует только компоненты (быстрое обновление Vite).
import type { CSSProperties } from 'react';

// Колонка подписи — 220px на широком экране и не больше 38% строки на узком: колонки ровные.
// `0px`, не `0`: так отдаёт style jsdom 31, тест сверяет строку целиком.
export const TABLE_ROW_COLUMNS = 'min(220px, 38%) minmax(0px, 1fr)';

// Поля страницы сужаются на телефоне: 40px с каждой стороны оставляли тексту
// 310px из 390. Ширину колонки (780, с оглавлением на ≥1100 — шире) задаёт styles/legal.css (.lg-col).
export const column: CSSProperties = { margin: '0 auto', padding: '64px clamp(20px, 6vw, 40px) 96px' };
// «← На главную» (тут, «Статьи», «Отзывы»): 44 по высоте — было 85×20 (QA мобильной версии 2026-11, М1).
export const backLink: CSSProperties = { fontSize: '0.8125rem', color: 'var(--text-faint)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', minHeight: 44, marginBottom: 32 };
export const eyebrow: CSSProperties = { fontSize: '0.75rem', fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--text-faint)', margin: '0 0 12px' };
// «Конфиденциальности» в 32px шире 310px — заголовок раздвигал страницу.
export const h1: CSSProperties = { fontFamily: 'var(--serif)', fontSize: 'clamp(1.625rem, 7vw, 3.375rem)', hyphens: 'auto', overflowWrap: 'anywhere', fontWeight: 400, lineHeight: 1.1, margin: '0 0 20px', letterSpacing: '-.01em' };
export const lead: CSSProperties = { fontSize: '1rem', color: 'var(--text-sub)', lineHeight: 1.8, margin: 0, maxWidth: 680 };
export const inlineLink: CSSProperties = { color: 'var(--accent)', textDecoration: 'none' };
