import { describe, expect, it } from 'vitest';
import { ALL_MODES } from '../schemaTherapyData';
import { buildProposedModeGuides, modeGuide } from '../guide';
import { GUIDE_SOURCES } from '../guide/sources';
import { getProposedModeById, PROPOSED_MODES } from './modeProposed';

const tr = (ty: string) => ty;
const guides = buildProposedModeGuides(tr);

describe('неофициальные режимы справочника (#2079)', () => {
  it('id уникальны и не пересекаются с базовыми режимами', () => {
    const ids = PROPOSED_MODES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    const base = new Set(ALL_MODES.map((m) => m.id));
    expect(ids.filter((id) => base.has(id))).toEqual([]);
  });

  it('у каждого режима ровно один раздел, в порядке реестра', () => {
    expect(guides.map((g) => g.modeId)).toEqual(
      PROPOSED_MODES.map((m) => m.id),
    );
  });

  it('раздел по форме: техник 2–5, заданий 1–4, источник на полке', () => {
    const shelf = new Set(GUIDE_SOURCES.map((s) => s.key));
    for (const g of guides) {
      expect(g.techniques.length, g.modeId).toBeGreaterThanOrEqual(2);
      expect(g.techniques.length, g.modeId).toBeLessThanOrEqual(5);
      expect(g.betweenSessions.length, g.modeId).toBeGreaterThanOrEqual(1);
      expect(g.betweenSessions.length, g.modeId).toBeLessThanOrEqual(4);
      expect(
        g.betweenSessions.some(
          (b) => b.kind === 'task' && b.type === 'mode_intro',
        ),
        g.modeId,
      ).toBe(false);
      expect(shelf.has('Эдвардс, 2022')).toBe(true);
      expect(g.sources).toContain('[Эдвардс, 2022]');
    }
  });

  it('лист режима находит и неофициальный раздел, группа — копинг или общий вид', () => {
    expect(modeGuide(tr, 'over_analyzer')?.modeId).toBe('over_analyzer');
    expect(getProposedModeById('rebel')?.groupId).toBe(
      'coping_overcompensation',
    );
    expect(getProposedModeById('catastrophiser')?.groupId).toBeUndefined();
    expect(getProposedModeById('vulnerable_child')).toBeUndefined();
    expect(getProposedModeById('rejected_child')?.groupId).toBe('child');
    expect(getProposedModeById('authentic_child')?.groupId).toBe('healthy');
    expect(getProposedModeById('shaming_critic')?.groupId).toBe('critic');
  });
});
