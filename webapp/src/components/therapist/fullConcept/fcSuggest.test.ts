// Что и куда предлагается в главах 6–8: чужое по смыслу в поле не попадает.
import { describe, expect, it } from 'vitest';
import { makeClientDetail } from '../clientDetail.test-helpers';
import { fcSources } from './fcSources';
import { openSuggestions } from './fcSuggestText';
import type { Doc, FcQuestion, FcTextField } from './fcTypes';
import { cyclesQuestions } from './questionsCycles';
import { goalsQuestions } from './questionsGoals';
import { relationQuestions } from './questionsRelation';

const extra = { plan: [], work: [] };
const sources = fcSources(makeClientDetail({
  clientDiary: [
    { type: 'gratitude', date: '2026-03-05', excerpt: 'солнце · чай' },
    { type: 'schema', date: '2026-03-04', excerpt: 'не ответили на письмо' },
    { type: 'mode', date: '2026-03-03', excerpt: 'ссора на кухне' },
  ],
  clientModeNotesData: [{
    modeId: 'detached_protector', triggers: '', feelings: '', thoughts: '', behavior: '', modeFunction: '',
    needs: '', needsMet: 'легче, но ненадолго', origins: '', healthyView: '', updatedAt: '2026-03-01',
  }],
}));

function fields(questions: FcQuestion[]): FcTextField[] {
  return questions.flatMap((q) => q.blocks).flatMap((b) => {
    if (b.kind === 'texts') return b.fields;
    if (b.kind !== 'steps') return [];
    return b.steps.flatMap((s) => s.parts).flatMap((p) => (p.kind === 'texts' ? p.fields : []));
  });
}
const texts = (list: FcTextField[], prefix: string) =>
  list.find((f) => f.id.startsWith(prefix))?.suggest?.map((s) => s.text);

describe('FullConcept: подсказки глав 6–8', () => {
  it('благодарность из дневника не предлагается эпизодом и не вытесняет ситуации', () => {
    const list = fields(cyclesQuestions(sources, {}, 'a'));
    expect(texts(list, 'event-')).toEqual(['не ответили на письмо', 'ссора на кухне']);
  });

  it('«даёт ли то, что нужно» — в «почему», а не в «что вышло между людьми»', () => {
    const doc: Doc = { cycles: { items: [{ id: 'a', copingModeIds: ['detached_protector'] }] } };
    const list = fields(cyclesQuestions(sources, doc, 'b'));
    expect(texts(list, 'why-')).toEqual(['легче, но ненадолго']);
    expect(texts(list, 'effect-')).toEqual([]);
  });

  it('слабое качество предлагается названием, без примера из жизни', () => {
    const doc: Doc = {
      modes: { healthy: { care: { level: 1, note: 'сорвался и накричал' } } },
      goals: { items: [{ id: 'g' }] },
    };
    const got = texts(fields(goalsQuestions(sources, doc, extra, 'x')), 'behavior-');
    expect(got).toHaveLength(1);
    expect(got).not.toContain('сорвался и накричал');
  });

  it('поверх набранного не предлагается то, что обрезалось бы посреди слова', () => {
    const items = [{ text: 'б'.repeat(100) }, { text: 'коротко' }];
    expect(openSuggestions('а'.repeat(150), items, 200)).toEqual([items[1]]);
    expect(openSuggestions('', items, 200)).toEqual(items);
  });

  it('типовые реакции — слова без источника, а не цитаты о клиенте', () => {
    const difficult = fields(relationQuestions(sources, extra)).find((f) => f.id === 'relation-difficult')!;
    expect(difficult.words).toContain('злюсь');
    expect(difficult.suggest ?? []).toEqual([]);
  });
});
