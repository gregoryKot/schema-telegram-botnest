// Знак листа «Для терапевта» по Симпсон: баланс связи и границ.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Сетка из четырёх зон: накал по вертикали, связь и ограничения по горизонтали; точка сессии стоит между зонами. */
export function BalanceGrid({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <rect
        x="30"
        y="6"
        width="60"
        height="52"
        rx="4"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <path
        d="M60 6 V58 M30 32 H90"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
      <circle cx="46" cy="20" r="6" fill={PAPER.sage} />
      <circle cx="74" cy="44" r="6" fill={PAPER.clay} />
    </Svg>
  );
}
