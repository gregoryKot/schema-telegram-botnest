// Обложки статей о СДВГ у взрослых: что это, признаки, лечение, прокрастинация, СДВГ у женщин
// (docs/design/PAPER_MOTIFS_2026-11.md, таблица «Обложки статей»). Холст и правила те же, что в
// ArticleScenesMethod.tsx; какая сцена у какой статьи — articleCoverScenes.ts.
import { INK } from './scenePaper';
import { Lift, SceneSvg } from './sceneKit';

/** Оттенок бумаги — из articleCoverModel.ts: у сцены своего по умолчанию нет, источник один. */
type CoverProps = { hue: number };
const GROUND = { stroke: INK.sage, strokeWidth: 7, strokeLinecap: 'round' } as const;
/** Строка на листе — бледный тон бумаги, как в CoverMended. */
const LINE = { fill: INK.brown, fillOpacity: 0.24 } as const;
const RIBBON = { fill: 'none', strokeWidth: 15, strokeLinecap: 'round' } as const;

const DULL = [{ y: 190, deg: -3 }, { y: 172, deg: 2 }, { y: 154, deg: -1 }];

/** «СДВГ простыми словами»: лента внимания проходит мимо стопки скучных дел и уходит к яркой
 *  полоске — внимание есть, только на скучном не включается, а на интересном не выключается. */
export function CoverWander({ hue }: CoverProps) {
  return (
    <SceneSvg hue={hue} sheet={null}>
      <Lift>
        <path d="M20 222 H300" {...GROUND} />
        {DULL.map((s) => <rect key={s.y} x="34" y={s.y} width="104" height="16" rx="4" fill={INK.sheet} transform={`rotate(${s.deg} 86 ${s.y + 8})`} />)}
        <rect x="236" y="58" width="30" height="160" rx="15" fill={INK.amber} />
        <path d="M44 112 C 84 52, 118 150, 160 96 S 214 34, 226 70" stroke={INK.clay} {...RIBBON} />
      </Lift>
    </SceneSvg>
  );
}

/** Строки опросника: отмеченные пункты — камешки мха, остальные — пустые гнёзда. */
const ROWS = [true, true, false, true, false].map((on, i) => ({ on, y: 70 + i * 28 }));

/** «Признаки и тест»: опросник с отмеченными пунктами и рядом полоска — тест подсказывает,
 *  стоит ли идти к врачу, а диагноз ставит разговор, а не сумма баллов. */
export function CoverChecklist({ hue }: CoverProps) {
  return (
    <SceneSvg hue={hue} sheet={null}>
      <Lift>
        <path d="M20 222 H300" {...GROUND} />
        <rect x="52" y="44" width="148" height="174" rx="14" fill={INK.sheet} />
        {ROWS.map((r) => (
          <g key={r.y}>
            <circle cx="78" cy={r.y + 6} r="9" fill={r.on ? INK.moss : INK.hollow} />
            <rect x="98" y={r.y} width="82" height="12" rx="6" {...LINE} />
          </g>
        ))}
        <rect x="238" y="70" width="30" height="148" rx="15" fill={INK.slate} />
      </Lift>
    </SceneSvg>
  );
}

const LEAF = 'M0 0 C 0 -30, 26 -46, 64 -46 C 64 -14, 38 0, 0 0 Z';

/** «Лечение»: полоска держится за опору — подвязки и колышек, и наверху у неё лист: лекарство
 *  облегчает доступ к действию, навыки и терапия учат им пользоваться, а расти — самой полоске. */
export function CoverSupport({ hue }: CoverProps) {
  return (
    <SceneSvg hue={hue} sheet={null}>
      <Lift>
        <path d="M20 222 H300" {...GROUND} />
        <rect x="128" y="50" width="12" height="168" rx="6" fill={INK.brown} />
        <rect x="146" y="74" width="30" height="144" rx="15" fill={INK.moss} transform="rotate(-3 161 218)" />
        <rect x="122" y="104" width="58" height="12" rx="6" fill={INK.clay} />
        <rect x="122" y="160" width="58" height="12" rx="6" fill={INK.clay} />
        <path d={LEAF} fill={INK.moss} transform="translate(170 78) rotate(-12)" />
      </Lift>
      <ellipse cx="66" cy="208" rx="22" ry="12" fill={INK.amber} />
      <ellipse cx="248" cy="208" rx="18" ry="10" fill={INK.slate} />
    </SceneSvg>
  );
}

/** Ступени: первая — совсем низкая, «самый маленький шаг». */
const STEPS = [{ x: 132, h: 22, fill: INK.amber }, { x: 184, h: 70, fill: INK.clay }, { x: 236, h: 128, fill: INK.plum }];

/** «Прокрастинация»: полоска у подножия ступеней, и первая ступень совсем низкая — не «заставить
 *  себя», а найти барьер и сделать самый маленький шаг. */
export function CoverSmallStep({ hue }: CoverProps) {
  return (
    <SceneSvg hue={hue} sheet={null}>
      <Lift>
        <path d="M20 222 H300" {...GROUND} />
        {STEPS.map((s) => <rect key={s.x} x={s.x} y={218 - s.h} width="52" height={s.h} rx="8" fill={s.fill} />)}
        <rect x="76" y="86" width="30" height="132" rx="15" fill={INK.moss} />
      </Lift>
    </SceneSvg>
  );
}

/** Полоски за листом шатаются — то, что прячет маскинг: наклон вокруг основания на земле. */
const BEHIND = [
  { x: 96, h: 150, deg: -22, fill: INK.plum },
  { x: 150, h: 196, deg: 10, fill: INK.amber },
  { x: 214, h: 160, deg: 24, fill: INK.slate },
];

/** «СДВГ у женщин»: впереди ровный лист с идеальными строками, а за ним шатаются полоски —
 *  снаружи организованность и надёжность, внутри постоянный контроль и перенапряжение. */
export function CoverMask({ hue }: CoverProps) {
  return (
    <SceneSvg hue={hue} sheet={null}>
      <Lift>
        <path d="M20 222 H300" {...GROUND} />
        {BEHIND.map((s) => (
          <rect key={s.x} x={s.x} y={218 - s.h} width="24" height={s.h} rx="12" fill={s.fill} transform={`rotate(${s.deg} ${s.x + 12} 218)`} />
        ))}
        <rect x="100" y="84" width="128" height="134" rx="12" fill={INK.sheet} />
        {[106, 128, 150, 172, 194].map((y) => <rect key={y} x="120" y={y} width="88" height="10" rx="5" {...LINE} />)}
      </Lift>
    </SceneSvg>
  );
}
