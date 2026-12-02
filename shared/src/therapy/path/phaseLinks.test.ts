import { describe, expect, it } from 'vitest';
import { PHASE_BUILDERS } from '../../schemaTherapy/guide/phases/all';
import { guidePhaseWeights } from './phaseLinks';

const tr = (ty: string) => ty;
const safety = PHASE_BUILDERS.map((b) => b(tr)).find((p) => p.id === 'safety')!;

describe('guidePhaseWeights — этапы пути по связям записи', () => {
  it('техника, режим и заметка этапа — вес 2 за упоминание самой записи', () => {
    expect(
      guidePhaseWeights(`technique:${safety.techniques![0]}/summary`, tr).get(
        'safety',
      ),
    ).toBeGreaterThanOrEqual(2);
    expect(
      guidePhaseWeights(`mode:${safety.modeIds![0]}/goal`, tr).get('safety'),
    ).toBeGreaterThanOrEqual(2);
    expect(
      guidePhaseWeights(`note:${safety.noteIds![0]}/points`, tr).get('safety'),
    ).toBeGreaterThanOrEqual(2);
  });

  it('схема и запрос — через свои режимы и техники', () => {
    expect(
      guidePhaseWeights('schema:abandonment/interventions', tr).size,
    ).toBeGreaterThan(0);
    expect(
      guidePhaseWeights('concern:depression/inSession', tr).size,
    ).toBeGreaterThan(0);
  });

  it('без связей или неизвестная запись — пусто', () => {
    expect(guidePhaseWeights('need:attachment/care', tr).size).toBe(0);
    expect(guidePhaseWeights('mode:unknown/goal', tr).size).toBe(0);
    expect(guidePhaseWeights('кривой адрес', tr).size).toBe(0);
  });
});
