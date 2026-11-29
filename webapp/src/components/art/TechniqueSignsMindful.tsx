// Знаки техник осознанности из книги ван Фресвайк: жонглирование и общение с близкими.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Осознанное жонглирование: два мяча в воздухе по дуге, один падает на линию дыхания. */
export function JugglingBalls({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M30 40 Q60 -8 90 40"
        {...ROUND}
        stroke={PAPER.amber}
        strokeWidth="3"
        strokeDasharray="4 5"
      />
      <circle cx="30" cy="42" r="7" fill={PAPER.sage} />
      <circle cx="90" cy="42" r="7" fill={PAPER.plum} />
      <circle cx="60" cy="52" r="5" fill={PAPER.clay} />
      <path d="M20 60 H100" {...ROUND} stroke={PAPER.moss} strokeWidth="3" />
    </Svg>
  );
}

/** Осознанное общение с близкими: два круга-человека, между ними пауза — две короткие вертикальные черты. */
export function PauseTalk({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="30" cy="26" r="9" fill={PAPER.sage} />
      <circle cx="90" cy="26" r="9" fill={PAPER.plum} />
      <path
        d="M54 16 V40 M66 16 V40"
        {...ROUND}
        stroke={PAPER.amber}
        strokeWidth="3"
      />
      <path
        d="M18 46 Q30 36 42 46 M78 46 Q90 36 102 46"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <path d="M24 58 H96" {...ROUND} stroke={PAPER.moss} strokeWidth="3" />
    </Svg>
  );
}
