// Знаки записей «Для терапевта», разведённые с чужими по смыслу: починка, узел, порог, ступень. Остальные — PracticeSignsRedrawnMore.tsx.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Чашка из двух половинок, склеенных янтарным швом: санкция как починка, не наказание. */
export function MendedCup({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M36 20 H60 V34 C60 46 52 52 46 52 C40 52 36 46 36 40 Z" fill={PAPER.sage} />
      <path d="M60 20 H84 V40 C84 46 80 52 74 52 C68 52 60 46 60 34 Z" fill={PAPER.moss} />
      <path d="M84 26 C98 24 98 42 82 42" {...ROUND} stroke={PAPER.moss} strokeWidth="4" />
      <path d="M60 18 L56 28 L62 36 L58 54" {...ROUND} stroke={PAPER.amber} strokeWidth="4" />
    </Svg>
  );
}

/** Разрезанная верёвка, концы связаны неплотным узлом: прощение — своё, примирение — вдвоём и не спеша. */
export function LooseKnot({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M12 44 C30 44 40 22 58 28" {...ROUND} stroke={PAPER.slate} strokeWidth="5" />
      <path d="M108 20 C90 20 80 42 62 36" {...ROUND} stroke={PAPER.slate} strokeWidth="5" />
      <circle cx="60" cy="32" r="8" {...ROUND} stroke={PAPER.amber} strokeWidth="4" />
      <path d="M12 44 L8 52 M108 20 L112 12" {...ROUND} stroke={PAPER.slate} strokeWidth="3" />
    </Svg>
  );
}

/** Рамка-порог, перед ней растяжка с флажком-колокольчиком, снаружи два круга пары: граница и сигнал. */
export function ThresholdBell({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <rect x="64" y="10" width="44" height="44" rx="6" {...ROUND} stroke={PAPER.moss} strokeWidth="4" />
      <circle cx="88" cy="32" r="8" fill={PAPER.sage} />
      <path d="M64 28 H52" {...ROUND} stroke={PAPER.amber} strokeWidth="3" />
      <path d="M52 28 V36 M46 36 H58 L52 44 Z" {...ROUND} stroke={PAPER.amber} strokeWidth="3" />
      <circle cx="16" cy="20" r="9" fill={PAPER.clay} />
      <circle cx="18" cy="46" r="9" fill={PAPER.plum} />
      <path d="M27 24 H38 M29 44 L38 38" {...ROUND} stroke={PAPER.slate} strokeWidth="2.5" />
    </Svg>
  );
}

/** Ступеньки, на одной камень поперёк, между ними маленькая ступень: шаг раздроблен. */
export function SplitStep({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M8 54 H34 V42 H60 V30 H84 V16 H112" {...ROUND} stroke={PAPER.slate} strokeWidth="4" />
      <path d="M60 36 H72" {...ROUND} stroke={PAPER.amber} strokeWidth="7" />
      <ellipse cx="46" cy="34" rx="10" ry="8" fill={PAPER.clay} />
    </Svg>
  );
}
