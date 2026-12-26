import { describe, expect, it } from 'vitest';
import { makeClientDetail } from '../clientDetail.test-helpers';
import { fcCase } from './fcCase';
import { fcCaseText } from './fcCaseText';
import { buildQuestions } from './fcChapters';
import { fcGaps } from './fcGaps';
import { fcSources } from './fcSources';
import type { Doc } from './fcTypes';

const FULL: Doc = {
  person: { age: '34', reasonNow: 'срывы на работе', impressionNow: ['tense'] },
  life: { spheres: { work: { score: 2, note: 'конфликты' }, family: { score: 3 } }, problems: [{ id: 'p', text: 'не сплю' }, { id: 'e', text: ' ' }] },
  roots: {
    childhood: 'строгая семья', temperament: ['anxious'],
    needs: { safety: { score: 1 }, play: { score: 2, schemaIds: ['emotional_inhibition'] }, worth: { score: -1 } },
  },
  schemas: { main: [{ schemaId: 'abandonment' }, { schemaId: 'defectiveness', experience: 'замирает' }] },
  modes: {
    happy: { play: 'гитара' }, healthy: { hope: { level: 3 }, care: { level: 1, note: 'забывает о друзьях' } },
    child: [{ id: 'c', modeId: 'vulnerable_child', trigger: 'молчание' }],
    critics: [{ modeId: 'punitive_critic', message: 'сам виноват' }],
    copings: [{ modeId: 'detached_protector', behavior: 'уходит в телефон' }],
  },
  cycles: { items: [{ id: 'k', event: 'не ответили' }, { id: 'empty' }] },
  relation: { alliance: { score: 4 }, mySchemaIds: ['self_sacrifice'] },
  goals: { items: [{ id: 'g', title: 'просить о помощи', schemaIds: ['defectiveness'] }, { id: 'blank' }], comment: 'начать с малого' },
};

const questions = (d: Doc) => buildQuestions(fcSources(makeClientDetail({})), d, { concerns: '', extra: { plan: [], work: [] }, draft: { cycle: 'd', goal: 'g2' } });

describe('fcGaps', () => {
  it('находит все пять разрывов, каждый ведёт к существующему вопросу', () => {
    const gaps = fcGaps(FULL, questions(FULL));
    expect(gaps.map((g) => g.to)).toEqual(['need-safety', 'problems', 'child-vulnerable_child', 'cycle-k', 'goals']);
    expect(gaps[1].text).toBe('Низких сфер: 2, а трудностей записано: 1');
    expect(gaps[4].text).toBe('«Покинутость»: пока без цели');
    const ids = new Set(questions(FULL).map((q) => q.id));
    expect(gaps.every((g) => ids.has(g.to))).toBe(true);
  });

  it('связанное не считается пробелом', () => {
    const linked: Doc = {
      ...FULL,
      life: { spheres: FULL.life?.spheres, problems: [{ id: 'a', text: 'Работа и учёба: конфликты' }, { id: 'b', text: 'ссоры' }] },
      roots: { needs: { safety: { score: 1, schemaIds: ['mistrust'] } } },
      modes: { ...FULL.modes, child: [{ id: 'c', modeId: 'vulnerable_child', copingModeId: 'detached_protector' }] },
      cycles: { items: [{ id: 'k', event: 'не ответили', schemaId: 'abandonment' }] },
      goals: { items: [{ id: 'g', schemaIds: ['abandonment', 'defectiveness'] }] },
    };
    expect(fcGaps(linked, questions(linked))).toEqual([]);
  });

  it('трудности не записаны — низкие сферы названы поимённо', () => {
    const d: Doc = { life: { spheres: FULL.life?.spheres } };
    expect(fcGaps(d, questions(d))[0].text).toBe('Оценка низкая, а трудности нет: «Работа и учёба», «Семья»');
  });

  it('две низкие сферы и трудность без названия сферы: ни одна не объявлена «без трудности»', () => {
    const d: Doc = { life: { spheres: FULL.life?.spheres, problems: [{ id: 'p', text: 'ссоры с мамой' }] } };
    expect(fcGaps(d, questions(d))[0].text).not.toMatch(/Семья|Работа/);
  });

  it('один Ребёнок, два копинга: второй ведёт в свой вопрос и закрывается «От чего защищает»', () => {
    const copings = [{ modeId: 'detached_protector' }, { modeId: 'compliant_surrenderer' }];
    const child = [{ id: 'c', modeId: 'vulnerable_child', copingModeId: 'detached_protector' }];
    const d: Doc = { modes: { child, copings } };
    expect(fcGaps(d, questions(d)).map((g) => g.to)).toEqual(['coping-compliant_surrenderer']);
    const done: Doc = { modes: { child, copings: [copings[0], { ...copings[1], protects: 'от стыда' }] } };
    expect(fcGaps(done, questions(done))).toEqual([]);
  });

  it('пока глава целей не начата, схемы без цели не показываются', () => {
    const d: Doc = { schemas: FULL.schemas };
    expect(fcGaps(d, questions(d))).toEqual([]);
  });
});

describe('fcCase и текст', () => {
  it('пустое не выводится, каждая запись ведёт к существующему вопросу', () => {
    expect(fcCase({})).toEqual({ schemas: [], copings: [], parts: [], scales: '' });
    expect(fcCase({ person: { age: ' ' }, cycles: { items: [{ id: 'x' }] }, goals: { items: [{ id: 'y' }] } }).parts).toEqual([]);
    const model = fcCase(FULL);
    expect(model.parts.map((p) => p.id)).toEqual(['person', 'life', 'roots', 'schemas', 'modes', 'cycles', 'relation', 'goals']);
    const ids = new Set(questions(FULL).map((q) => q.id));
    const all = [...model.schemas, ...model.copings, ...model.parts.flatMap((p) => p.items)].map((i) => i.to);
    expect(all.filter((to) => !ids.has(to))).toEqual([]);
  });

  it('цели нумеруются по месту в списке, шкалы поясняются только при оценках', () => {
    const model = fcCase({ goals: { items: [{ id: 'a' }, { id: 'b', title: 'отдыхать' }] } });
    expect(model.parts[0].items[0].head).toBe('2. отдыхать');
    expect(model.scales).toBe('');
    expect(fcCaseText(model, 'т', 'д')).not.toContain('0–5');
    expect(fcCase(FULL).scales).toContain('0–5');
  });

  it('текст несёт записанное словами, без пустых строк-заглушек', () => {
    const text = fcCaseText(fcCase(FULL), 'Разбор случая · Анна', '26 декабря 2026 г.');
    for (const part of ['Разбор случая · Анна', 'Главные схемы: Покинутость', '- Возраст: 34', 'Работа и учёба: 2 из 6 · конфликты', 'Сотрудничество — 4 из 5', '1. просить о помощи: Дефективность', 'Комментарий: начать с малого', '- Пока слабо: Заботиться не только о себе — забывает о друзьях']) {
      expect(text).toContain(part);
    }
    expect(text).not.toMatch(/undefined|2\. Без названия|Случай 2/);
  });
});
