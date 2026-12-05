import { describe, expect, it } from 'vitest';
import { isCompiledPractice } from './guideNotes';
import { buildProposedModeGuides } from './modes/proposed';
import type { ModeGuide } from './types';

const guide = (over: Partial<ModeGuide>): ModeGuide => ({
  modeId: 'passive_resistor',
  goal: 'Цель',
  what: 'Что это [Эдвардс, 2022].',
  techniques: [],
  betweenSessions: [],
  sources: '[Эдвардс, 2022]',
  ...over,
});

describe('isCompiledPractice: пометка «как работать — вывод составителей»', () => {
  it('неофициальный режим с каналами без ссылки — пометка есть', () => {
    expect(
      isCompiledPractice(guide({ cognitive: 'Взвесить цену режима.' })),
    ).toBe(true);
  });

  it('хотя бы один канал со ссылкой — пометки нет', () => {
    expect(
      isCompiledPractice(
        guide({
          cognitive: 'Взвесить цену режима.',
          behavioral: 'Пробовать отказ [Эдвардс, 2022].',
        }),
      ),
    ).toBe(false);
  });

  it('каналов нет — помечать нечего', () => {
    expect(isCompiledPractice(guide({ cognitive: '  ' }))).toBe(false);
  });

  it('официальный режим не помечается', () => {
    expect(
      isCompiledPractice(
        guide({
          modeId: 'vulnerable_child',
          cognitive: 'Взвесить цену режима.',
        }),
      ),
    ).toBe(false);
  });

  it('в данных справочника помеченные режимы есть, но не все', () => {
    const guides = buildProposedModeGuides((informal) => informal);
    const marked = guides.filter(isCompiledPractice);
    expect(marked.map((g) => g.modeId)).toContain('passive_resistor');
    expect(marked.length).toBeLessThan(guides.length);
  });
});
