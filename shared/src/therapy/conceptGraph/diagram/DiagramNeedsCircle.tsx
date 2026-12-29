import type { DiagramCircle } from './diagramTypes';

/** Круг потребностей и подпись в две строки (titleY — середина первой): слой SVG под фигурами. */
export function DiagramNeedsCircle({
  circle: { cx, cy, r, title },
  titleY,
}: {
  circle: DiagramCircle;
  titleY: number;
}) {
  const last = title.slice(title.lastIndexOf(' ') + 1);
  return (
    <>
      <circle
        data-needs-circle
        cx={cx}
        cy={cy}
        r={r}
        fill="var(--surface)"
        stroke="var(--line-strong)"
        strokeWidth={1.5}
      />
      <text
        x={cx}
        y={titleY}
        textAnchor="middle"
        dominantBaseline="central"
        style={{ font: 'var(--type-action)', fill: 'var(--text)' }}
      >
        <tspan>{title.slice(0, -last.length)}</tspan>
        <tspan x={cx} dy="1.3em">
          {last}
        </tspan>
      </text>
    </>
  );
}
