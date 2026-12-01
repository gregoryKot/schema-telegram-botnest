// Знаки листов по Симпсон: четыре фазы КСТ при булимии и круг группы при РПП («Для терапевта»).
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Четыре ступени: фазы протокола, на верхней стоит точка-цель. */
export function PhaseSteps({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <path
        d="M16 56 H38 V44 H58 V32 H78 V20 H100"
        {...ROUND}
        stroke={PAPER.slate}
        strokeWidth="3"
      />
      <circle cx="100" cy="10" r="6" fill={PAPER.sage} />
    </Svg>
  );
}

/** Круг из шести точек и сидящий в нём ведущий: группа-семья вокруг центра. */
export function GroupRing({ size }: ArtProps) {
  const dots = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * Math.PI) / 3;
    return { x: 60 + 24 * Math.cos(a), y: 32 + 22 * Math.sin(a), i };
  });
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <ellipse
        cx="60"
        cy="32"
        rx="24"
        ry="22"
        {...ROUND}
        stroke={PAPER.brown}
        strokeWidth="2"
        strokeDasharray="3 4"
      />
      {dots.map((d) => (
        <circle
          key={d.i}
          cx={d.x}
          cy={d.y}
          r="5"
          fill={d.i % 3 === 0 ? PAPER.clay : PAPER.sage}
        />
      ))}
    </Svg>
  );
}
