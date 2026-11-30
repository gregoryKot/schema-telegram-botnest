// Знак техники «Репетиция уверенного разговора на стуле» (Келлогг, гл. 4): какой знак у какой техники — techniqueSigns.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Человек слева, от него три всё более широкие дуги голоса к стулу напротив. */
export function AssertiveVoice({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="20" cy="30" r="10" fill={PAPER.clay} />
      <path d="M12 54 H28" {...ROUND} stroke={PAPER.brown} strokeWidth="3" />
      <path
        d="M40 24 Q46 30 40 36"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
      <path
        d="M50 18 Q60 30 50 42"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
      <path
        d="M60 12 Q74 30 60 48"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
      <path
        d="M86 54 H108 M90 54 V38 H104 V54"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
        strokeDasharray="4 5"
      />
    </Svg>
  );
}
