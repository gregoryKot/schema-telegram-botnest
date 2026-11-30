// Знаки заметок «Для терапевта» по книге Райс и Фогель: план на случай пропусков, различение гнева по осям.
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Лист календаря: пропущенная встреча перечёркнута, к ней протянута линия-мостик. */
export function DropoutPlan({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <rect
        x="12"
        y="8"
        width="62"
        height="50"
        rx="6"
        fill={PAPER.sage}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
      <path d="M12 20 H74" {...ROUND} stroke={PAPER.brown} strokeWidth="2" />
      <circle cx="28" cy="32" r="3" fill={PAPER.moss} />
      <circle cx="43" cy="32" r="3" fill={PAPER.moss} />
      <circle cx="58" cy="32" r="3" fill={PAPER.moss} />
      <circle cx="28" cy="46" r="3" fill={PAPER.moss} />
      <circle
        cx="43"
        cy="46"
        r="5"
        fill="none"
        stroke={PAPER.clay}
        strokeWidth="2"
      />
      <path
        d="M40 43 L46 49 M46 43 L40 49"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="2"
      />
      <path
        d="M49 46 H92"
        {...ROUND}
        stroke={PAPER.clay}
        strokeWidth="2.5"
        strokeDasharray="1 6"
      />
      <circle
        cx="100"
        cy="46"
        r="8"
        fill={PAPER.moss}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
      <path
        d="M96 46 L99 49 L104 43"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="2"
      />
    </Svg>
  );
}

/** Три шкалы с метками на разных местах: режимы различаются по осям, а не по громкости. */
export function AngerAxes({ size }: ArtProps) {
  const rows = [
    { y: 16, x: 38, color: PAPER.clay },
    { y: 32, x: 82, color: PAPER.plum },
    { y: 48, x: 58, color: PAPER.slate },
  ];
  return (
    <Svg size={size} viewBox="0 0 120 64">
      {rows.map((r) => (
        <g key={r.y}>
          <path
            d="M14 16 V48"
            {...ROUND}
            stroke={PAPER.brown}
            strokeWidth="2"
          />
          <path
            d={`M14 ${r.y} H106`}
            {...ROUND}
            stroke={PAPER.brown}
            strokeWidth="2"
          />
          <path
            d={`M106 ${r.y - 3} V${r.y + 3}`}
            {...ROUND}
            stroke={PAPER.brown}
            strokeWidth="2"
          />
          <circle
            cx={r.x}
            cy={r.y}
            r="6"
            fill={r.color}
            stroke={PAPER.brown}
            strokeWidth="2"
          />
        </g>
      ))}
    </Svg>
  );
}
