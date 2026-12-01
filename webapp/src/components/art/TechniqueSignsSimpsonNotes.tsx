// Знаки листов по Симпсон: баланс связи и границ («Для терапевта»), построение позитивной схемы (техника).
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

/** Два стула: на левом гаснущая схема (пунктир), на правом растущая позитивная, между ними зазор: они не разговаривают. */
export function SchemaPair({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M22 54 V30 H44 V54 M22 42 H44"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
        strokeDasharray="4 4"
      />
      <path
        d="M76 54 V30 H98 V54 M76 42 H98"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
      />
      <circle cx="87" cy="16" r="6" fill={PAPER.sage} />
      <path d="M87 24 V30" {...ROUND} stroke={PAPER.sage} strokeWidth="2" />
    </Svg>
  );
}
