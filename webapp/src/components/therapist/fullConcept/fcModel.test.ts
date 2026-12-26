import { describe, expect, it } from 'vitest';
import { makeClientDetail, partialConcept } from '../clientDetail.test-helpers';
import { buildQuestions, FC_SCREEN_CHAPTERS } from './fcChapters';
import { chapterProgress, resumeId, siblings } from './fcModel';
import { fcSources, suggestions } from './fcSources';
import { openSuggestions, takeSuggestion } from './fcSuggestText';
import type { Doc, FcQuestion } from './fcTypes';

const BUILD = { concerns: '', extra: { plan: [], work: [] }, draft: { cycle: 'c1', goal: 'g1' } };
const empty = fcSources(makeClientDetail());
const list = (doc: Doc = {}, sources = empty) => buildQuestions(sources, doc, BUILD);
const find = (questions: FcQuestion[], id: string) => questions.find((q) => q.id === id)!;

describe('вопросы и прогресс', () => {
  it('у каждой главы экрана есть вопросы, id не повторяются', () => {
    const questions = list();
    for (const c of FC_SCREEN_CHAPTERS) expect(chapterProgress(questions, c.id, {}).total).toBeGreaterThan(0);
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });

  it('ответ записывается в документ, считается отвеченным и сдвигает место продолжения', () => {
    const scale = find(list(), 'need-safety').blocks[0];
    if (scale.kind !== 'scale') throw new Error('первым блоком — шкала');
    const doc = scale.set({}, 0);
    expect(doc.roots?.needs?.safety?.score).toBe(0);
    expect(chapterProgress(list(doc), 'roots', doc).done).toBe(1);
    const person = find(list(), 'person').blocks[0];
    if (person.kind !== 'texts') throw new Error('поля');
    expect(resumeId(list(), {})).toBe('person');
    expect(resumeId(list(), person.fields[0].set({}, '34'))).toBe('reason');
  });

  it('потребности — один подраздел из девяти вопросов', () => {
    const questions = list();
    expect(siblings(questions, find(questions, 'need-play'))).toHaveLength(9);
  });

  it('низкая сфера становится заготовкой трудности', () => {
    const doc: Doc = { life: { spheres: { family: { score: 2, note: 'ссоры' }, work: { score: 5 } } } };
    const block = find(list(doc), 'problems').blocks[0];
    if (block.kind !== 'problems') throw new Error('трудности');
    expect(block.suggest.map((s) => s.text)).toEqual(['Семья: ссоры']);
  });
});

describe('предложения из данных клиента', () => {
  const detail = makeClientDetail({
    localConcept: { earlyExperience: 'рос у бабушки' },
    concept: partialConcept({ currentProblems: 'бессонница', needLinks: [{ needId: 'attachment', ratings: {}, notes: { child: 'мама уезжала' } }] }),
    clientSchemaNotesData: [{ schemaId: 'mistrust', triggers: '', feelings: '', thoughts: '', origins: 'обманывали', reality: '', healthyView: '', behavior: '' }],
    clientData: { name: null, mySchemaIds: [], myModeIds: [], ysqCompletedAt: null, ysqActiveSchemaIds: ['failure', 'mistrust'], ysqHistory: [{ id: 1, completedAt: '', scores: [{ id: 'mistrust', pct5plus: 0, avg: 5 }, { id: 'failure', pct5plus: 0, avg: 3 }] }], childhoodRatings: { attachment: 3 } },
    ysqSchemaIds: ['failure', 'mistrust'],
  });
  const sources = fcSources(detail);

  it('берёт из концептуализации, карточек и колеса, сильные по тесту — первыми', () => {
    expect(sources.ysqTop).toEqual(['mistrust', 'failure']);
    const [scale, texts] = find(list({}, sources), 'need-safety').blocks;
    if (scale.kind !== 'scale' || texts.kind !== 'texts') throw new Error('шкала и поле');
    expect(scale.facts).toEqual(['На «Колесе детства» у клиента: 3 из 10']);
    expect(texts.fields[0].suggest?.map((s) => s.text)).toEqual(['мама уезжала', 'обманывали']);
  });

  it('пустые и повторы отбрасываются; взятое дописывается и из предложений уходит', () => {
    const items = suggestions(['  ', 'a'], ['сон', 'b'], ['сон', 'c'], [undefined, 'd']);
    expect(items).toEqual([{ text: 'сон', from: 'b' }]);
    const next = takeSuggestion('устаёт', 'сон', 100);
    expect(next).toBe('устаёт\nсон');
    expect(takeSuggestion(next, 'сон', 100)).toBe(next);
    expect(openSuggestions(next, items, 100)).toEqual([]);
    expect(openSuggestions('abc', [{ text: 'abcdef' }], 3)).toEqual([]);
    expect(takeSuggestion('', 'длинное', 3)).toBe('дли');
  });
});
