// Знаки листов по Симпсон (гл. 10): голос Здорового Взрослого по схемам.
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
