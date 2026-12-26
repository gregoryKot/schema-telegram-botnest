// Знаки плиток «Перед сессией»: первая встреча (заметка first_session) и два стула (техника chairwork).
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Двое на одной земле, от меньшего к большему тянется дуга: знакомство только начинается. */
export function FirstMeeting({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M8 58 H112" {...ROUND} stroke={PAPER.sage} strokeWidth="4" />
      <circle cx="80" cy="36" r="20" fill={PAPER.moss} />
      <circle cx="32" cy="43" r="13" fill={PAPER.clay} />
      <path d="M47 24 C52 17 56 15 62 15" {...ROUND} stroke={PAPER.amber} strokeWidth="4" />
    </Svg>
  );
}

/** Два стула друг напротив друга. */
export function TwoChairs({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M18 8 V58 M18 36 H44 V58" {...ROUND} stroke={PAPER.clay} strokeWidth="6" />
      <path d="M102 8 V58 M102 36 H76 V58" {...ROUND} stroke={PAPER.moss} strokeWidth="6" />
    </Svg>
  );
}
