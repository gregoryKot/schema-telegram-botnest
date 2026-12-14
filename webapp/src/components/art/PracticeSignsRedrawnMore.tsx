// Продолжение PracticeSignsRedrawn.tsx: шкала чувства, поддержка со спины стула, ряд ролей терапевта.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Вертикальная шкала с делениями, отметка у верхней зоны, над ней черта-рамка: на этом передают супервизору. */
export function FeelingScale({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M44 58 V8" {...ROUND} stroke={PAPER.slate} strokeWidth="2.5" />
      <path d="M44 52 H52 M44 42 H52 M44 32 H52 M44 22 H52 M44 12 H52" {...ROUND} stroke={PAPER.slate} strokeWidth="2.5" />
      <rect x="36" y="6" width="26" height="22" rx="5" {...ROUND} stroke={PAPER.moss} strokeWidth="3" />
      <circle cx="44" cy="22" r="6" fill={PAPER.clay} />
    </Svg>
  );
}

/** Стул и фигура-круг позади него с ладонью на спинке: поддержать себя голосом Здорового Взрослого. */
export function ChairBacking({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path d="M40 12 V54 M40 38 H72 V54" {...ROUND} stroke={PAPER.slate} strokeWidth="5" />
      <circle cx="22" cy="22" r="9" fill={PAPER.moss} />
      <path d="M26 34 C28 42 30 44 38 44" {...ROUND} stroke={PAPER.moss} strokeWidth="5" />
      <circle cx="58" cy="26" r="6" fill={PAPER.clay} />
    </Svg>
  );
}

/** Стул клиента и ряд из пяти разных фигур, одна выделена: роль терапевта подбирают под клиента. */
export function RoleRow({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="14" cy="36" r="5" fill={PAPER.sage} />
      <circle cx="28" cy="36" r="7" fill={PAPER.slate} />
      <circle cx="46" cy="36" r="9" fill={PAPER.amber} />
      <circle cx="64" cy="36" r="6" fill={PAPER.plum} />
      <circle cx="78" cy="36" r="8" fill={PAPER.moss} />
      <path d="M96 12 V54 M96 38 H114 V54" {...ROUND} stroke={PAPER.slate} strokeWidth="4" />
    </Svg>
  );
}
