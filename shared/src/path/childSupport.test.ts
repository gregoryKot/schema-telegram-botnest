import { describe, expect, it } from 'vitest';
import { CHILD_SELF_PHRASES, buildChildSupport } from './childSupport';
import { laneForMode } from '../map/mapVm';
import { MODE_PLAIN_WORDS } from '../mode/modePlainWords';

const childModes = Object.keys(MODE_PLAIN_WORDS).filter(
  (id) => laneForMode(id) === 'backstage',
);

describe('childSupport', () => {
  it('фраза есть у каждой детской части — и только у них', () => {
    expect(Object.keys(CHILD_SELF_PHRASES).sort()).toEqual(childModes.sort());
  });

  it('злой и импульсивной части — пауза, а не те же слова, что уязвимой', () => {
    const of = (id: string) => buildChildSupport(id, (ty) => ty).phrase;
    expect(of('angry_child')).not.toBe(of('vulnerable_child'));
    expect(of('impulsive_child')).toContain('подождать');
    expect(of('vulnerable_child')).toContain('не брошу');
  });

  it('обращение — по форме; работать с частью в одиночку не зовёт', () => {
    const view = buildChildSupport('lonely_child', (_, vy) => vy);
    expect(view.title).toBe('Скажите это себе');
    expect(view.about).toContain('не в одиночку');
  });
});
