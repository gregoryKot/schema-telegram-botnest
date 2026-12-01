// Знаки листов «Для терапевта» о форматах группы (Хендбук, гл. IV.5): форматы, стационар, краткая КПТ, психодинамика.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Три круга разного размера в ряд: один и тот же круг группы в разных форматах. */
export function GroupFormats({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle
        cx="26"
        cy="38"
        r="12"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <circle
        cx="60"
        cy="32"
        r="18"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
      />
      <circle cx="96" cy="38" r="12" fill={PAPER.sage} />
    </Svg>
  );
}

/** Дом с дверью: группа в стационаре — рамка, в которой человек живёт. */
export function GroupInpatient({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M24 56 V28 L60 8 L96 28 V56 Z"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
      />
      <rect x="52" y="38" width="16" height="18" rx="2" fill={PAPER.clay} />
    </Svg>
  );
}

/** Короткая лестница из трёх ступеней с флажком: краткий формат с чёткой целью. */
export function GroupBriefSteps({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M24 56 H46 V40 H68 V24 H90"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <path
        d="M90 24 V8 L106 14 L90 20"
        {...ROUND}
        stroke={PAPER.moss}
        strokeWidth="3"
      />
    </Svg>
  );
}

/** Круг и одна пунктирная связь через центр: группа как арена повторения отношений. */
export function GroupDepth({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle
        cx="60"
        cy="32"
        r="24"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
      <path
        d="M38 22 L82 42"
        {...ROUND}
        stroke={PAPER.plum}
        strokeWidth="3"
        strokeDasharray="3 5"
      />
      <circle cx="38" cy="22" r="5" fill={PAPER.clay} />
      <circle cx="82" cy="42" r="5" fill={PAPER.sage} />
    </Svg>
  );
}
