// Знак техники из книги Стивенс и Рёдигер: незаконченное предложение. Какой знак у какой техники — techniqueSigns.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Строка текста обрывается пунктирной чертой, под ней круг: то, что предложение скрывало. */
export function SentenceGap({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M12 20 H64" {...ROUND} stroke={PAPER.slate} strokeWidth="3" />
      <path d="M72 20 H108" {...ROUND} stroke={PAPER.clay} strokeWidth="3" strokeDasharray="3 5" />
      <path d="M12 34 H44" {...ROUND} stroke={PAPER.slate} strokeWidth="3" />
      <circle cx="84" cy="48" r="9" fill={PAPER.amber} />
    </Svg>
  );
}
