import type { CSSProperties, ReactNode } from 'react';
import { Skeleton } from '../Skeleton';
import { shapeOf, type ShapePart } from './shapeMemory';
import type { Bar } from './shapeBars';
import '../../styles/cabinet-skeletons.css';

/** Силуэт блока таким, каким экран был в прошлый раз: плитки и подписи настоящие, вместо данных — полосы. Впервые — `children`. */
export function Ghost({ part, className = '', children }: { part: ShapePart; className?: string; children?: ReactNode }) {
  const shape = shapeOf(part);
  if (!shape) return children;
  return <div className={`sks-ghost ${className}`} style={{ height: shape.h }} aria-hidden="true">{shape.b.map((b, i) => <Piece key={i} bar={b} />)}</div>;
}

const ink = (c?: string) => (c?.startsWith('--') ? `var(${c})` : c);

function Piece({ bar: { x, y, w, h, r, c, o, s, t, f, l } }: { bar: Bar }) {
  const at: CSSProperties = { position: 'absolute', left: x, top: y, width: w, height: h };
  if (t && f) {
    const [fontWeight, fontSize, letterSpacing, serif] = f;
    return <span className={serif ? 'sks-ghost-page' : undefined} style={{ ...at, color: ink(c), fontWeight, fontSize, letterSpacing, lineHeight: `${l ?? h}px`, whiteSpace: l && l < h ? 'normal' : undefined }}>{t}</span>;
  }
  if (!c) return <Skeleton width={w} height={h} radius={r} style={at} />;
  return <span className={[o && 'sks-ghost-line', s && 'sks-ghost-lift'].filter(Boolean).join(' ') || undefined} style={{ ...at, borderRadius: r, background: ink(c) }} />;
}
