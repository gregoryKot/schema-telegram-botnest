import { describe, it, expect } from 'vitest';
import type { OwnTemplateView } from '../../../../../../shared/src/therapy/path/ownTemplate';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import { builtInOptions, EMPTY_ID, ownOptionId, ownOptions, pickedAfterDelete, resolveChoice } from './pathCreateOptions';
import { ownTemplateSizeText } from './templateSize';

const templates = buildPathTemplates((ty) => ty);
const own = (id: number): OwnTemplateView => ({
  id, name: `Мой ${id}`, createdAt: '', updatedAt: '',
  body: { v: 1, phases: [
    { name: 'А', weeks: 4, items: [{ rubric: 'Р', text: 'т', sourceAddress: null }] },
    { name: 'Б', weeks: 2, items: [] },
  ] },
});

describe('pathCreateOptions', () => {
  it('строка своего шаблона: фазы, недели, пункты', () => {
    expect(ownTemplateSizeText(own(1).body)).toBe('2 фазы · 6 нед. · 1 пункт');
    expect(ownTemplateSizeText({ v: 1, phases: [{ name: 'А', weeks: null, items: [] }] })).toBe('1 фаза');
  });

  it('свои опции получают id own:N и имя', () => {
    expect(ownOptions([own(5)])).toEqual([{ id: 'own:5', name: 'Мой 5', sub: ['2 фазы · 6 нед. · 1 пункт'] }]);
    expect(builtInOptions(templates)).toHaveLength(templates.length);
  });

  it('resolveChoice: свой → ownTemplateId, встроенный → шаблон, пусто → null', () => {
    expect(resolveChoice(ownOptionId(5), templates, [own(5)])).toEqual({ kind: 'own', ownTemplateId: 5 });
    expect(resolveChoice(templates[0].id, templates, [])).toEqual({ kind: 'builtin', template: templates[0] });
    expect(resolveChoice(EMPTY_ID, templates, [])).toEqual({ kind: 'builtin', template: null });
  });

  it('pickedAfterDelete: сбрасывает только выбор удалённого', () => {
    expect(pickedAfterDelete('own:5', 5, templates)).toBe(templates[0].id);
    expect(pickedAfterDelete('own:6', 5, templates)).toBe('own:6');
    expect(pickedAfterDelete('own:5', 5, [])).toBe(EMPTY_ID);
  });
});
