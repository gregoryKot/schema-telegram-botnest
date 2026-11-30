// Знаки групповых упражнений из книги Райс и Фогель. Какой знак у какой техники — techniqueSigns.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Два человека и пунктирная черта между ними: граница личного пространства, к которой подходят. */
export function EdgeLine({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="26" cy="22" r="8" fill={PAPER.slate} />
      <path
        d="M12 56 C12 40 40 40 40 56"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <path
        d="M62 8 V56"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="3"
        strokeDasharray="3 5"
      />
      <circle cx="98" cy="22" r="8" fill={PAPER.amber} />
      <path
        d="M84 56 C84 40 112 40 112 56"
        {...ROUND}
        stroke={PAPER.amber}
        strokeWidth="3"
      />
    </Svg>
  );
}

/** Два листа бумаги рядом, как лица за масками, и сеточка из точек перед ними: попытки достучаться. */
export function PaperMasks({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <rect
        x="40"
        y="8"
        width="18"
        height="30"
        rx="2"
        fill={PAPER.sage}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
      <rect
        x="62"
        y="8"
        width="18"
        height="30"
        rx="2"
        fill={PAPER.sage}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
      <path
        d="M36 56 C36 44 84 44 84 56"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
      <circle cx="14" cy="32" r="3" fill={PAPER.clay} />
      <circle cx="22" cy="24" r="3" fill={PAPER.clay} />
      <circle cx="22" cy="40" r="3" fill={PAPER.clay} />
    </Svg>
  );
}
