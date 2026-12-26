import { describe, expect, it } from 'vitest';
import type { TechniqueGuide } from '../../../../../shared/src/schemaTherapy/guide';
import { planFieldRule } from '../../../../../shared/src/therapy/plan/planRegistry';
import { betweenRubricSeed, betweenSeed, channelSeed, interventionSeed, planDraft, pointLabel, seedFor, sessionSeed, techniqueDraft } from './guidePlan';

describe('guidePlan — заготовка пункта плана из статьи справочника', () => {
  it('направление «Как работать»: рубрика и поле — ключ направления, по части на абзац-совет, пояснение и строки «—» при нём', () => {
    const seed = channelSeed('cognitive', 'Оценить риск [Арнтц, 5.1.1]. Потом — за и против.\nСпросить о прошлом:\nчто помогало;\n— кто был рядом.');
    expect(seed).toMatchObject({ rubric: 'cognitive', field: 'cognitive', label: 'Когнитивные (через понимание)' });
    expect(seed.parts).toEqual(['Оценить риск. Потом — за и против.', 'Спросить о прошлом:\nчто помогало;\n— кто был рядом.']);
  });

  it('метки книг не попадают в части пункта: ни скобок, ни двойных пробелов, ни висящей точки', () => {
    const seed = interventionSeed('Объяснить, как растут дети [Арнтц, табл. 6.1; Арнтц ПРЛ, гл. 9]. Ребёнок не виноват [Арнтц]  .');
    expect(seed.parts).toEqual(['Объяснить, как растут дети. Ребёнок не виноват.']);
    for (const p of seed.parts) expect(p).not.toMatch(/\[|\]|\s{2}|\s\./);
  });

  it('«На сессии»: по части на технику', () => {
    const techniques = [{ name: 'Рескриптинг' }, { name: 'Работа со стульями' }] as TechniqueGuide[];
    expect(sessionSeed(techniques)).toMatchObject({ rubric: 'session', parts: ['Рескриптинг', 'Работа со стульями'] });
  });

  it('«Между сессиями»: одно задание — один пункт, пояснение под названием; без пояснения — одно название', () => {
    expect(betweenSeed({ kind: 'custom', title: 'Письмо себе', text: 'Написать письмо. Прочитать вслух.' }).parts)
      .toEqual(['Письмо себе\nНаписать письмо. Прочитать вслух.']);
    expect(betweenSeed({ kind: 'task', type: 'mode_card' as never, title: 'Карточка режима' }).parts).toEqual(['Карточка режима']);
  });

  it('рубрика «Между сессиями» целиком: по части на название пункта', () => {
    const seed = betweenRubricSeed([{ kind: 'custom', title: 'Письмо себе', text: 'Написать письмо.' }, { kind: 'task', type: 'mode_card' as never, title: 'Карточка режима' }]);
    expect(seed).toMatchObject({ rubric: 'between', field: 'betweenSessions', label: 'Между сессиями', parts: ['Письмо себе', 'Карточка режима'] });
  });

  it('пункт «Что делать» схемы: рубрика по смыслу пункта, её можно сменить; адрес — раздел «Что делать»', () => {
    const seed = interventionSeed('Рескриптинг сцен ухода [Янг, гл. 7]. Сначала безопасное место.');
    expect(seed).toMatchObject({ rubric: 'experiential', field: 'interventions', label: 'Что делать', pickRubric: true });
    expect(seed.parts).toEqual(['Рескриптинг сцен ухода. Сначала безопасное место.']);
    expect(planDraft(seed, { kind: 'schema', id: 'abandonment' }).sourceAddress).toBe('schema:abandonment/interventions');
    expect(pointLabel('Рескриптинг сцен ухода [Янг, гл. 7]. Сначала безопасное место.')).toBe('Рескриптинг сцен ухода.');
  });

  it('заготовка помнит статью: вид, id и поле', () => {
    const draft = planDraft(channelSeed('behavioral', 'Договориться.'), { kind: 'mode', id: 'bully_attack' });
    expect(draft.sourceAddress).toBe('mode:bully_attack/behavioral');
  });

  it('seedFor: рубрика из правила поля, «выбор» — подсказка по тексту, поле без «В план» и группа «терапевт» — ошибка', () => {
    expect(seedFor('concern', 'crisis', ['Оценить риск.'])).toMatchObject({ rubric: 'safety', label: 'Безопасность' });
    expect(seedFor('concern', 'crisis', ['Оценить риск.']).pickRubric).toBeUndefined();
    expect(seedFor('schema', 'interventions', ['Рескриптинг сцен.'])).toMatchObject({ pickRubric: true });
    expect(() => seedFor('mode', 'sources', ['x'])).toThrow('нет рубрики');
    expect(() => seedFor('note', 'text', ['x'], { group: 'therapist' })).toThrow('нет рубрики');
  });

  it('техника с её листа: рубрика и поле — по реестру «В план», расхождение краснит', () => {
    const draft = techniqueDraft({ id: 'chairwork', name: 'Работа со стульями' });
    expect(planFieldRule('technique', draft.field)).toEqual({ rubric: draft.rubric });
    expect(draft).toMatchObject({ label: 'Работа со стульями', parts: ['Работа со стульями'], sourceAddress: 'technique:chairwork/summary' });
  });
});
