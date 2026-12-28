import { describe, it, expect } from 'vitest';
import { buildSchemaIntroExplainer } from './schemaFlowExplainers';
import {
  buildModeIntroExplainer,
  buildModeDiaryExplainer,
} from '../mode/modeFlowExplainers';
import { schemaIntro } from '../pattern/weekPatternText';

const ty = (a: string) => a;
const vy = (_a: string, b: string) => b;

describe('пояснения карточек и дневников', () => {
  it('называют место, которое есть в приложении, а не «Мои заметки»', () => {
    for (const tr of [ty, vy]) {
      expect(buildSchemaIntroExplainer(tr)).toContain('в «Паттернах»');
      expect(buildSchemaIntroExplainer(tr)).not.toContain('Моих заметках');
    }
  });

  it('дневник режимов не привязан ко вчерашнему дню: запись бывает о том, что сейчас', () => {
    for (const tr of [ty, vy]) {
      expect(buildModeDiaryExplainer(tr)).not.toContain('вчерашн');
      expect(buildModeIntroExplainer(tr)).not.toContain('вчерашн');
    }
  });
});

describe('вводная теста схем', () => {
  it('обещает то же время, что и сам тест', () => {
    expect(schemaIntro(ty).chip).toBe('15–20 мин');
  });
});
