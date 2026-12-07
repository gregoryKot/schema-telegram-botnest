// Знаки, разведённые с чужими: техника «Решение проблем» (было общее Check) и заметка
// «Образы с детьми: меры предосторожности» (было общее Activation). Кто какой знак берёт — techniqueSigns.ts, guideSignsModel.ts.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Узел-задача слева, три пути к вариантам; выбран и испробован один — закрашенный. */
export function SolvePaths({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="22" cy="32" r="11" fill={PAPER.clay} />
      <path
        d="M34 28 C54 14 72 12 86 14"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
        strokeDasharray="4 6"
      />
      <path d="M34 32 H84" {...ROUND} stroke={PAPER.moss} strokeWidth="4" />
      <path
        d="M34 36 C54 50 72 52 86 50"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
        strokeDasharray="4 6"
      />
      <circle
        cx="94"
        cy="14"
        r="6"
        fill="none"
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <circle cx="96" cy="32" r="10" fill={PAPER.moss} />
      <circle
        cx="94"
        cy="50"
        r="6"
        fill="none"
        stroke={PAPER.slate}
        strokeWidth="3"
      />
    </Svg>
  );
}

/** Рамка образа, в ней маленький круг — ребёнок; снаружи большая дуга укрывает рамку, сбоку открыт выход. */
export function GuardedImage({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <rect x="40" y="18" width="40" height="32" rx="6" fill={PAPER.sage} />
      <circle cx="56" cy="36" r="7" fill={PAPER.amber} />
      <path
        d="M28 50 C28 14 92 14 92 50"
        {...ROUND}
        stroke={PAPER.plum}
        strokeWidth="5"
      />
      <path
        d="M80 38 H108"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="3"
        strokeDasharray="4 5"
      />
    </Svg>
  );
}
