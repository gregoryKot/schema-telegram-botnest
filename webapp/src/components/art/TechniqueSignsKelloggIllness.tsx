// Знак техники «Болезнь на стуле» (Келлогг, гл. 9): какой знак у какой техники — kelloggTechniqueSign.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Слева человек и над ним точки его ролей, справа угловатая фигура болезни; между стульями стрелки в обе стороны. */
export function IllnessChairs({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="20" cy="32" r="10" fill={PAPER.clay} />
      <circle cx="12" cy="12" r="2.5" fill={PAPER.sage} />
      <circle cx="20" cy="9" r="2.5" fill={PAPER.sage} />
      <circle cx="28" cy="12" r="2.5" fill={PAPER.sage} />
      <path
        d="M12 54 H28 M92 54 H108"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
      />
      <path
        d="M100 22 L110 30 L106 42 L94 42 L90 30 Z"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <path
        d="M38 28 H76 M70 22 L76 28 L70 34 M82 40 H44 M50 34 L44 40 L50 46"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
    </Svg>
  );
}
