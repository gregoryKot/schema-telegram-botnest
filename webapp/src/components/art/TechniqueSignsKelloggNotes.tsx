// Знаки листов «Для терапевта» по Келлоггу: ценности и стулья, сравнение подходов к Критику, полярности.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Человек между двумя рамками-обычаями: стулья стоят по краям, у каждого своя ценность. */
export function ValuesChairs({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="60" cy="32" r="10" fill={PAPER.clay} />
      <rect x="8" y="14" width="26" height="36" rx="4" {...ROUND} stroke={PAPER.slate} strokeWidth="3" />
      <rect x="86" y="14" width="26" height="36" rx="4" {...ROUND} stroke={PAPER.moss} strokeWidth="3" />
      <path d="M38 32 H46 M82 32 H74" {...ROUND} stroke={PAPER.brown} strokeWidth="3" />
    </Svg>
  );
}

/** Одна точка и две дороги от неё: два подхода к одному Критику. */
export function TwoApproaches({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="16" cy="32" r="8" fill={PAPER.clay} />
      <path d="M26 30 C48 30 56 14 100 14" {...ROUND} stroke={PAPER.slate} strokeWidth="3" />
      <path d="M26 34 C48 34 56 50 100 50" {...ROUND} stroke={PAPER.moss} strokeWidth="3" />
      <circle cx="106" cy="14" r="4" fill={PAPER.sage} />
      <circle cx="106" cy="50" r="4" fill={PAPER.sage} />
    </Svg>
  );
}

/** Коромысло с двумя чашами: две стороны полярности удерживаются вместе. */
export function PolarityBeam({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M60 14 V52 M44 52 H76" {...ROUND} stroke={PAPER.brown} strokeWidth="3" />
      <path d="M18 26 L102 18" {...ROUND} stroke={PAPER.slate} strokeWidth="3" />
      <circle cx="18" cy="38" r="9" fill={PAPER.clay} />
      <circle cx="102" cy="30" r="9" fill={PAPER.sage} />
      <path d="M18 26 V29 M102 18 V21" {...ROUND} stroke={PAPER.slate} strokeWidth="2" />
    </Svg>
  );
}
