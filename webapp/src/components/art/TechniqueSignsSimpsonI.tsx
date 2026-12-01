// Знаки листов по Симпсон: застревание группы при РПП и «химия» терапевта и клиента («Для терапевта»).
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Дорожка упирается в калитку: точка остановилась перед ней, за калиткой — цель. */
export function StuckGate({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M12 44 H92" {...ROUND} stroke={PAPER.slate} strokeWidth="3" />
      <path d="M64 18 V50" {...ROUND} stroke={PAPER.brown} strokeWidth="4" />
      <circle cx="46" cy="44" r="6" fill={PAPER.clay} />
      <circle cx="100" cy="44" r="5" fill={PAPER.sage} />
    </Svg>
  );
}

/** Две пересекающиеся окружности: терапевт и клиент, общее поле посередине. */
export function ChemistryPair({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle
        cx="48"
        cy="32"
        r="20"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <circle
        cx="72"
        cy="32"
        r="20"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="3"
      />
      <circle cx="60" cy="32" r="5" fill={PAPER.sage} />
    </Svg>
  );
}
