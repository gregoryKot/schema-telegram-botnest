import { describe, expect, it } from 'vitest';
import { changedChapters, rebaseDoc } from './patch';
import type { FullConceptDoc } from './types';

const base: FullConceptDoc = {
  person: { age: '30', work: 'школа' },
  goals: { items: [{ id: 'a', title: 'x' }] },
};

describe('changedChapters', () => {
  it('только изменённые главы, новая глава — тоже', () => {
    expect(
      changedChapters(base, { ...base, person: { age: '31' }, relation: {} }),
    ).toEqual(['person', 'relation']);
    expect(changedChapters(base, structuredClone(base))).toEqual([]);
  });
});

describe('changedChapters: порядок ключей', () => {
  it('тот же ответ сервера в другом порядке полей — не изменение', () => {
    const local: FullConceptDoc = {
      goals: { items: [{ id: 'a', title: 'x', behavior: 'y' }] },
    };
    const server: FullConceptDoc = {
      goals: { items: [{ behavior: 'y', title: 'x', id: 'a' }] },
    };
    expect(changedChapters(server, local)).toEqual([]);
  });
});

describe('rebaseDoc', () => {
  it('своё поле и чужое поле одной главы сохраняются оба', () => {
    const local = { ...base, person: { age: '31', work: 'школа' } };
    const server = {
      ...base,
      person: { age: '30', work: 'вуз' },
      life: { problems: [] },
    };
    expect(rebaseDoc(base, local, server)).toEqual({
      person: { age: '31', work: 'вуз' },
      goals: base.goals,
      life: { problems: [] },
    });
  });

  it('список берётся целиком от того, кто его менял', () => {
    const local = { ...base, goals: { items: [] } };
    const server = {
      ...base,
      goals: { items: [{ id: 'b' }], comment: 'с ноутбука' },
    };
    expect(rebaseDoc(base, local, server).goals).toEqual({
      items: [],
      comment: 'с ноутбука',
    });
  });

  it('стёртое у себя поле не воскресает с сервера', () => {
    const local = { ...base, person: { age: '30' } };
    expect(rebaseDoc(base, local, base).person).toEqual({ age: '30' });
  });
});
