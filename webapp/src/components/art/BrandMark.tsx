// Знак «Всё по схеме» (docs/design/PAPER_2026-11.md, «Язык знаков»): дуга-ладони держит
// круг. Геометрия общая с favicon, иконками PWA и футером карточек шаринга
// (shared/src/share/kit/brandMark.ts), цвета — токены. Декор: имя продукта несёт текст рядом.
import {
  ARC, ARC_D, CORE, FIT_TRANSFORM, MARK_VIEW, TILE_RX,
} from '../../../../shared/src/share/kit/brandMark';

const MARK_STYLE = { display: 'block', flexShrink: 0 } as const;

/** С плиткой — белая, как иконка приложения, и при тёмной теме (light-lock). `bare` — без плитки: знак прямо на
 *  листе или строкой в колонке знаков списка; цвета берёт у темы, чтобы читаться и на тёмном листе. */
export function BrandMark({ size = 32, bare = false, className }: { size?: number; bare?: boolean; className?: string }) {
  return (
    <svg className={[!bare && 'light-lock', className].filter(Boolean).join(' ') || undefined} style={MARK_STYLE}
         width={size} height={size} viewBox={`0 0 ${MARK_VIEW} ${MARK_VIEW}`}
         aria-hidden="true" focusable="false" data-brand-mark={bare ? 'bare' : 'tile'}>
      {!bare && <rect width={MARK_VIEW} height={MARK_VIEW} rx={TILE_RX} fill="var(--bg)" />}
      <g transform={FIT_TRANSFORM}>
        <path d={ARC_D} fill="none" stroke="var(--accent)" strokeWidth={ARC.width} strokeLinecap="round" />
        <circle cx={CORE.cx} cy={CORE.cy} r={CORE.r} fill="var(--art-coral)" />
      </g>
    </svg>
  );
}
