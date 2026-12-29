// @vitest-environment jsdom
// Пустые разделы: подложка у всех одна (её рисует EmptyScene), знак — и сцена, и мелкий мотив — ложится на неё.
import type { ComponentType } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { EmptyScene } from './EmptyScene';
import { expectSceneContract } from '../art/sceneContract.test-helpers';
import type { ArtProps } from '../art/paper';
import { Layers, Pebbles, Ribbon, Sheets } from '../art/PaperArt';
import { Check } from '../art/PaperArtSigns';
import { SceneCabinet } from '../art/SceneCabinet';
import { SceneConceptStart } from '../art/AppScenesMore';
import { SceneMap } from '../art/SceneMap';

afterEach(cleanup);

const ARTS: Record<string, ComponentType<ArtProps>> = {
  Layers, Pebbles, Ribbon, Sheets, Check,
  SceneCabinet: () => <SceneCabinet />, SceneConceptStart: () => <SceneConceptStart />, SceneMap: () => <SceneMap />,
};
const draw = (name: string) => render(<EmptyScene art={ARTS[name]} title="Пусто" text="Текст" />).container.querySelector('.tk-empty-art')!;

describe('EmptyScene: картинка', () => {
  it.each(Object.keys(ARTS))('%s: одна сцена с одной подложкой, без своей', (name) => {
    const art = draw(name);
    expect(art.querySelectorAll('svg.scn')).toHaveLength(1);
    expect(art.querySelectorAll('.scn-sheet')).toHaveLength(1);
    expect(art.querySelector('svg.scn')!.children.length).toBeGreaterThan(5); // два листа, квадратик с нижним, земля — и знак
  });

  it('подложка одинаковая у всех, рисунок у каждого свой', () => {
    const parts = Object.keys(ARTS).map((n) => [...draw(n).querySelector('svg.scn')!.children].map((c) => c.outerHTML));
    expect(new Set(parts.map((p) => p.slice(0, 5).join(''))).size).toBe(1);
    expect(new Set(parts.map((p) => p.slice(5).join(''))).size).toBe(parts.length);
  });

  it('контракт сцены «Карт»', () => expectSceneContract(<SceneMap />));
});
