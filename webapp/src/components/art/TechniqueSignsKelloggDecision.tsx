// Знаки техник «Стулья любящего комитета» и «Расстановка сил при решении» (Келлогг, гл. 5, 8): какой знак у какой техники — techniqueSigns.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Человек слева, напротив — три тёплых стула полукругом: комитет из любящих. */
export function LoveCommittee({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="22" cy="32" r="10" fill={PAPER.clay} />
      <path
        d="M68 12 V28 H80 M68 12 H74"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
      <path
        d="M84 30 V46 H96 M84 30 H90"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
      <path
        d="M68 40 V56 H80 M68 40 H74"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
      <path
        d="M40 32 H56"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
        strokeDasharray="2 5"
      />
    </Svg>
  );
}

/** Два стула друг против друга, между ними две встречные стрелки: силы за и против; сбоку стул терапевта. */
export function ForceField({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M14 46 V26 H28 V46 M14 26 H20"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="3"
      />
      <path
        d="M92 46 V26 H106 V46 M106 26 H100"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <path
        d="M36 30 H54 M50 26 L54 30 L50 34"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="3"
      />
      <path
        d="M84 40 H66 M70 36 L66 40 L70 44"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <path
        d="M52 60 H68"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
        strokeDasharray="4 5"
      />
    </Svg>
  );
}
