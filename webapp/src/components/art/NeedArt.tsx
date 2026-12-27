// Пять потребностей — один язык знаков (docs/design/PAPER_2026-11.md, «Язык
// знаков»): полоска бумаги — живая сила потребности, та же, что в пяти
// полосках трекера. Привязанность — две полоски склонились друг к другу;
// автономия — одна стоит прямо, сама; выражение — из полоски выходит волна,
// голос; спонтанность — полоска подпрыгнула дугой; границы — полоска внутри
// своей рамки. Как значок потребности (NeedArt, `need`) —
// цвет этой потребности; как знак другого смысла (рамка метода) — палитра бумаги (paper.ts).
import type { ReactElement } from 'react';
import type { NeedId } from '../../../../shared/src/needs/types';
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

interface NeedProps extends ArtProps { need?: boolean }
/** Основная и вторая форма: у значка потребности — --need-N (NEED_ORDER) и его светлый тон. */
function tones(need: boolean | undefined, n: number, main: string, second: string) {
  return need
    ? { main: `var(--need-${n})`, second: `color-mix(in oklch, var(--need-${n}) 45%, white)` }
    : { main, second };
}

const STROKE = { width: 16, rx: 8 } as const;
/** Полоска: x — левый край, высота h, наклон deg вокруг нижней точки. */
function Stroke({ x, h, deg = 0, fill, y }: { x: number; h: number; deg?: number; fill: string; y?: number }) {
  const top = y ?? 60 - h;
  return <rect x={x} y={top} width={STROKE.width} height={h} rx={STROKE.rx} fill={fill} transform={`rotate(${deg} ${x + 8} 60)`} />;
}

export function Attachment({ size, need }: NeedProps) {
  const c = tones(need, 1, PAPER.sage, PAPER.clay);
  return (
    <Svg size={size} mark="need" viewBox="0 0 120 64">
      <Stroke x={40} h={50} deg={14} fill={c.main} />
      <Stroke x={64} h={50} deg={-14} fill={c.second} />
    </Svg>
  );
}
export function Autonomy({ size, need }: NeedProps) {
  const c = tones(need, 2, PAPER.moss, PAPER.sage);
  return (
    <Svg size={size} mark="need" viewBox="0 0 120 64">
      <path d="M16 60 H104" stroke={c.second} strokeWidth="4" strokeLinecap="round" />
      <Stroke x={52} h={54} fill={c.main} />
    </Svg>
  );
}
export function Expression({ size, need }: NeedProps) {
  const c = tones(need, 3, PAPER.moss, PAPER.clay);
  return (
    <Svg size={size} mark="need" viewBox="0 0 120 64">
      <Stroke x={24} h={50} fill={c.main} />
      <path d="M46 20 C 58 8, 68 32, 80 20 S 102 8, 110 20" fill="none" stroke={c.second} strokeWidth="9" strokeLinecap="round" />
    </Svg>
  );
}
function Play({ size, need }: NeedProps) {
  const c = tones(need, 4, PAPER.amber, PAPER.clay);
  return (
    <Svg size={size} mark="need" viewBox="0 0 120 64">
      <path d="M22 58 C 30 10, 90 10, 98 58" fill="none" stroke={c.main} strokeWidth="16" strokeLinecap="round" />
      <circle cx="60" cy="14" r="5" fill={c.second} />
    </Svg>
  );
}
export function Limits({ size, need }: NeedProps) {
  const c = tones(need, 5, PAPER.moss, PAPER.clay);
  return (
    <Svg size={size} mark="need" viewBox="0 0 120 64">
      <rect x="26" y="4" width="68" height="56" rx="14" fill="none" stroke={c.main} strokeWidth="8" />
      <Stroke x={52} h={36} fill={c.second} y={14} />
    </Svg>
  );
}

const BY_NEED: Record<NeedId, (p: NeedProps) => ReactElement> = {
  attachment: Attachment, autonomy: Autonomy, expression: Expression, play: Play, limits: Limits,
};

/** Мотив потребности по id; неизвестный id — ничего (без выдуманной картинки). */
/** `plain` — тот же мотив как знак темы (SignArt, «Справочник»): палитра бумаги, не цвет потребности. */
export function NeedArt({ id, size, plain }: ArtProps & { id: string; plain?: boolean }) {
  const Art = BY_NEED[id as NeedId];
  return Art ? <Art size={size} need={!plain} /> : null;
}
