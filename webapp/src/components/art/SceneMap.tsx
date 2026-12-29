// Знак «Карт» — пустой раздел и пустой холст: белый лист, на нём три фигуры, соединённые линиями.
import { INK } from './scenePaper';
import { Lift, SceneSvg } from './sceneKit';

export function SceneMap({ hue = 70 }: { hue?: number }) {
  return (
    <SceneSvg hue={hue} patch={240} patchAt="tr" sheet="b">
      <Lift>
        <path d="M36 212 H284" stroke={INK.sage} strokeWidth="7" strokeLinecap="round" />
        <rect x="60" y="62" width="192" height="146" rx="14" fill={INK.sheet} />
      </Lift>
      <path d="M104 108 L204 100 L160 170 Z" fill="none" stroke={INK.sage} strokeWidth="6" strokeLinejoin="round" />
      <circle data-node="" cx="104" cy="108" r="22" fill={INK.moss} />
      <rect data-node="" x="174" y="82" width="60" height="36" rx="10" fill={INK.slate} />
      <ellipse data-node="" cx="160" cy="170" rx="28" ry="18" fill={INK.clay} />
    </SceneSvg>
  );
}
