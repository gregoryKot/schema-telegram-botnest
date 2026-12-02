import { describe, it, expect } from 'vitest';
import type { PracticeGroupId, PracticeNote } from '../../../../../shared/src/schemaTherapy/guide';
import { planAdviceNotes } from './planAdviceNotes';

const note = (id: string, group: PracticeGroupId, links: Partial<PracticeNote> = {}): PracticeNote =>
  ({ id, group, title: id, summary: '', points: [], sources: '', ...links });
const ctx = { modeIds: ['vulnerable_child'], schemaIds: ['failure'] };
const ids = (list: PracticeNote[]) => list.map((n) => n.id);

describe('planAdviceNotes', () => {
  it('находит заметку по режиму клиента', () => {
    expect(ids(planAdviceNotes([note('a', 'stuck', { modeIds: ['vulnerable_child'] }), note('b', 'stuck', { modeIds: ['angry_child'] })], ctx))).toEqual(['a']);
  });

  it('находит заметку по схеме клиента', () => {
    expect(ids(planAdviceNotes([note('a', 'hard', { schemaIds: ['failure'] })], ctx))).toEqual(['a']);
  });

  it('заметки группы «Терапевт и формат» не попадают', () => {
    expect(planAdviceNotes([note('a', 'therapist', { modeIds: ['vulnerable_child'] })], ctx)).toEqual([]);
  });

  it('больше совпадений — выше, при равных — исходный порядок', () => {
    const list = [
      note('one', 'start', { modeIds: ['vulnerable_child'] }),
      note('two', 'method', { modeIds: ['vulnerable_child'], schemaIds: ['failure'] }),
      note('three', 'start', { schemaIds: ['failure'] }),
    ];
    expect(ids(planAdviceNotes(list, ctx))).toEqual(['two', 'one', 'three']);
  });

  it('не больше лимита', () => {
    const list = Array.from({ length: 8 }, (_, i) => note(`n${i}`, 'start', { modeIds: ['vulnerable_child'] }));
    expect(planAdviceNotes(list, ctx)).toHaveLength(5);
    expect(planAdviceNotes(list, ctx, 2)).toHaveLength(2);
  });

  it('нет совпадений или связей — пусто', () => {
    expect(planAdviceNotes([note('a', 'start'), note('b', 'start', { modeIds: ['angry_child'] })], ctx)).toEqual([]);
    expect(planAdviceNotes([note('a', 'start', { modeIds: ['vulnerable_child'] })], { modeIds: [], schemaIds: [] })).toEqual([]);
  });
});
