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

  it('список без ключа берётся целиком от того, кто его менял', () => {
    const local = { ...base, person: { impressionNow: ['тёплый'] } };
    const server = { ...base, person: { impressionNow: ['тихий'] } };
    expect(rebaseDoc(base, local, server).person).toEqual({
      impressionNow: ['тёплый'],
    });
  });

  it('трудности, случаи и цели сливаются по id: чужое добавление не теряется', () => {
    const was: FullConceptDoc = {
      life: { problems: [{ id: 'p', text: 'сон' }] },
      cycles: { items: [{ id: 'c', event: 'ссора' }] },
      goals: { items: [{ id: 'g', title: 'x' }] },
    };
    const local: FullConceptDoc = {
      life: { problems: [{ id: 'p', text: 'сон и еда' }] },
      cycles: { items: [{ id: 'c', event: 'ссора', effect: 'ушли' }] },
      goals: { items: [] },
    };
    const server: FullConceptDoc = {
      life: { problems: [...was.life!.problems!, { id: 'q', text: 'долг' }] },
      cycles: { items: [{ id: 'c', event: 'ссора', why: 'одна' }] },
      goals: { items: [{ id: 'g', title: 'x' }, { id: 'h' }] },
    };
    expect(rebaseDoc(was, local, server)).toEqual({
      life: {
        problems: [
          { id: 'p', text: 'сон и еда' },
          { id: 'q', text: 'долг' },
        ],
      },
      cycles: {
        items: [{ id: 'c', event: 'ссора', effect: 'ушли', why: 'одна' }],
      },
      goals: { items: [{ id: 'h' }] },
    });
  });

  it('стёртое у себя поле не воскресает с сервера', () => {
    const local = { ...base, person: { age: '30' } };
    expect(rebaseDoc(base, local, base).person).toEqual({ age: '30' });
  });
});

describe('rebaseDoc: списки по выбору сливаются поэлементно', () => {
  const was: FullConceptDoc = {
    schemas: { main: [{ schemaId: 'mistrust' }, { schemaId: 'failure' }] },
  };
  const main = (...items: { schemaId: string; experience?: string }[]) => ({
    schemas: { main: items },
  });

  it('тексты разных элементов из двух окон и чужое добавление остаются', () => {
    const local = main(
      { schemaId: 'mistrust', experience: 'моё' },
      { schemaId: 'failure' },
    );
    const server = main(
      { schemaId: 'mistrust' },
      { schemaId: 'failure', experience: 'чужое' },
      { schemaId: 'abandonment' },
    );
    expect(rebaseDoc(was, local, server)).toEqual(
      main(
        { schemaId: 'mistrust', experience: 'моё' },
        { schemaId: 'failure', experience: 'чужое' },
        { schemaId: 'abandonment' },
      ),
    );
  });

  it('своё удаление остаётся удалением; чужое — только если элемент не трогали', () => {
    const local = main({ schemaId: 'mistrust' });
    const server = main(
      { schemaId: 'mistrust' },
      { schemaId: 'failure', experience: 'чужое' },
    );
    expect(rebaseDoc(was, local, server)).toEqual(
      main({ schemaId: 'mistrust' }),
    );
    const edited = main(
      { schemaId: 'mistrust' },
      { schemaId: 'failure', experience: 'моё' },
    );
    expect(rebaseDoc(was, edited, main())).toEqual(
      main({ schemaId: 'failure', experience: 'моё' }),
    );
  });

  it('поля одного элемента из двух окон; копинги и Критики — по режиму', () => {
    const before: FullConceptDoc = {
      modes: {
        child: [{ id: 'a', modeId: 'angry_child' }],
        critics: [{ modeId: 'guilt_critic' }],
        copings: [{ modeId: 'detached_protector' }],
      },
    };
    const local: FullConceptDoc = {
      modes: {
        child: [{ id: 'a', modeId: 'angry_child', trigger: 'моё' }],
        critics: [{ modeId: 'guilt_critic' }, { modeId: 'punitive_critic' }],
        copings: [{ modeId: 'detached_protector', cost: 'моё' }],
      },
    };
    const server: FullConceptDoc = {
      modes: {
        child: [{ id: 'a', modeId: 'angry_child', experience: 'чужое' }],
        critics: [{ modeId: 'guilt_critic', message: 'чужое' }],
        copings: [{ modeId: 'detached_protector', value: 'чужое' }],
      },
    };
    expect(rebaseDoc(before, local, server).modes).toEqual({
      child: [
        { id: 'a', modeId: 'angry_child', trigger: 'моё', experience: 'чужое' },
      ],
      critics: [
        { modeId: 'guilt_critic', message: 'чужое' },
        { modeId: 'punitive_critic' },
      ],
      copings: [{ modeId: 'detached_protector', cost: 'моё', value: 'чужое' }],
    });
  });

  it('сверх предела список не растёт: своё остаётся', () => {
    const copings = (...ids: string[]): FullConceptDoc => ({
      modes: { copings: ids.map((modeId) => ({ modeId })) },
    });
    const merged = rebaseDoc(copings(), copings('a', 'b'), copings('c', 'd'));
    expect(merged).toEqual(copings('a', 'b', 'c'));
  });

  it('две супервизии, записанные в разных окнах, остаются обе', () => {
    const one = { id: 'a', request: 'первый' };
    const two = { id: 'b', request: 'второй' };
    const merged = rebaseDoc(
      {},
      { supervision: { items: [one] } },
      { supervision: { items: [two] } },
    );
    expect(merged.supervision?.items).toEqual([one, two]);
  });
});
