// Знак «Карт» — пустой раздел и пустой холст: три фигуры, соединённые линиями, прямо на подложке.
import { INK } from './scenePaper';
import { Lift, SceneSvg } from './sceneKit';

export function SceneMap({ hue = 70 }: { hue?: number }) {
  return (
    <SceneSvg hue={hue} patch={240} patchAt="tr" sheet="b">
      <path d="M36 212 H284" stroke={INK.sage} strokeWidth="7" strokeLinecap="round" />
      <path d="M104 108 L204 100 L160 170 Z" fill="none" stroke={INK.sage} strokeWidth="6" strokeLinejoin="round" />
      <Lift>
        <circle data-node="" cx="104" cy="108" r="22" fill={INK.moss} />
        <rect data-node="" x="174" y="82" width="60" height="36" rx="10" fill={INK.slate} />
        <ellipse data-node="" cx="160" cy="170" rx="28" ry="18" fill={INK.clay} />
      </Lift>
    </SceneSvg>
  );
}
