// Знак техники «Двойные вопросы» (Райс–Фогель, гл. 4). Какой знак у какой техники — techniqueSigns.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Два вопроса друг за другом: второй чуть ниже и правее, между ними пауза. */
export function DoubleAsk({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <rect
        x="10"
        y="8"
        width="52"
        height="22"
        rx="8"
        fill={PAPER.sage}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
      <path d="M22 19 H50" {...ROUND} stroke={PAPER.brown} strokeWidth="3" />
      <rect
        x="58"
        y="34"
        width="52"
        height="22"
        rx="8"
        fill={PAPER.sage}
        stroke={PAPER.moss}
        strokeWidth="2"
      />
      <path d="M70 45 H98" {...ROUND} stroke={PAPER.moss} strokeWidth="3" />
      <circle cx="40" cy="39" r="2.5" fill={PAPER.clay} />
      <circle cx="40" cy="48" r="2.5" fill={PAPER.clay} />
    </Svg>
  );
}
