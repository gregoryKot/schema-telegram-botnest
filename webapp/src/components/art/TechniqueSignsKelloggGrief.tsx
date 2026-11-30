// Знак техники «Стулья горя и недосказанного» (Келлогг, гл. 2): какой знак у какой техники — techniqueSigns.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Два стула друг против друга: слева живой круг, справа пунктирный (того, кого нет); между ними развилка «держать или отпускать». */
export function UnsaidChairs({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="20" cy="30" r="10" fill={PAPER.clay} />
      <circle
        cx="100"
        cy="30"
        r="10"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
        strokeDasharray="3 4"
      />
      <path
        d="M12 52 H28 M92 52 H108"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
      />
      <path
        d="M36 30 H52 M52 30 Q60 18 70 18 M52 30 Q60 42 70 42"
        {...ROUND}
        stroke={PAPER.sage}
        strokeWidth="3"
      />
    </Svg>
  );
}
