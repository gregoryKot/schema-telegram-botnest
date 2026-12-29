import { PAPER } from './paper';
import { letterGlyph, type GlyphPart } from './clientLetterGlyphs';

const part = (g: GlyphPart, i: number) => {
  const ink = PAPER[g.ink];
  if (g.kind === 'dot') return <circle key={i} cx={g.cx} cy={g.cy} r={g.r} fill={ink} />;
  const stroke = { stroke: ink, strokeWidth: 14, strokeLinecap: 'round' as const, fill: 'none' };
  return g.kind === 'line'
    ? <line key={i} x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} {...stroke} />
    : <path key={i} d={g.d} {...stroke} strokeLinejoin="round" />;
};

/** Знак клиента — один на плитках, в меню и в поиске ⌘K: первая буква имени из деталей знаков Справочника; размер — ds-parts.css. */
export function ClientLetter({ name }: { name: string }) {
  return (
    <svg className="tc-letter" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {letterGlyph(name).map(part)}
    </svg>
  );
}
