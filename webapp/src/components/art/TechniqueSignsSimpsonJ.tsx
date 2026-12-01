// Знаки листов по Симпсон (гл. 10): голос Здорового Взрослого по схемам и режимы, мешающие выздоровлению.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Две реплики-«облачка» разной высоты: одно послание не подходит всем схемам. */
export function AdultVoice({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <rect x="14" y="10" width="52" height="22" rx="8" fill={PAPER.sage} />
      <path d="M26 32 L22 42 L36 32" fill={PAPER.sage} />
      <rect x="54" y="30" width="52" height="22" rx="8" fill={PAPER.clay} />
      <path d="M94 52 L98 60 L84 52" fill={PAPER.clay} />
      <path d="M24 21 H56" {...ROUND} stroke={PAPER.brown} strokeWidth="2" />
      <path d="M64 41 H96" {...ROUND} stroke={PAPER.brown} strokeWidth="2" />
    </Svg>
  );
}

/** Тропа и три камня поперёк: режимы, перекрывшие дорогу выздоровлению. */
export function BlockingModes({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M10 52 C40 52 40 12 70 12 H110"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
        strokeDasharray="2 6"
      />
      <ellipse cx="34" cy="48" rx="9" ry="6" fill={PAPER.plum} />
      <ellipse cx="54" cy="26" rx="8" ry="6" fill={PAPER.clay} />
      <ellipse cx="82" cy="12" rx="7" ry="5" fill={PAPER.brown} />
    </Svg>
  );
}
