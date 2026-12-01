// Знаки по Симпсон: стул в комнате жизни (техника), кирпичная стена с просветом (заметка «Для терапевта»).
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Рамка комнаты, у левой стены стул режима, дальше точка-цель: расстояние показывает власть. */
export function RoomChair({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M12 54 V10 H108 V54"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="2"
      />
      <path
        d="M26 52 V38 H40 V52 M26 45 H40"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
      />
      <circle cx="92" cy="34" r="6" fill={PAPER.sage} />
      <path
        d="M46 45 H80"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="2"
        strokeDasharray="3 4"
      />
    </Svg>
  );
}

/** Два ряда кирпичей с просветом: блок на пути к выздоровлению и щель в нём. */
export function BlockWall({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M16 22 H50 M70 22 H104 M16 38 H34 M54 38 H104 M16 54 H50 M70 54 H104 M34 22 V38 M70 22 V38 M50 38 V54"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="3"
      />
      <circle cx="60" cy="22" r="5" fill={PAPER.sage} />
    </Svg>
  );
}
