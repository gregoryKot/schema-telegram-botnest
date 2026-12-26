import { describe, expect, it } from 'vitest';
import { makeClientDetail, partialConcept } from '../clientDetail.test-helpers';
import { buildQuestions } from './fcChapters';
import { initialOpen, questionFilled } from './fcModel';
import { fcSources } from './fcSources';
import type { Doc, FcBlock, FcQuestion } from './fcTypes';

const BUILD = { concerns: '', extra: { plan: [], work: [] }, draft: { cycle: 'c1', goal: 'g1' } };
const sources = fcSources(makeClientDetail({
  concept: partialConcept({ modeLinks: [{ modeId: 'punitive_critic', alias: '', schemaIds: [], needIds: [], origin: '', manifest: 'ты всё портишь', strategy: '' }] }),
  activeModeIds: ['enraged_child', 'punitive_critic'],
}));
const list = (doc: Doc = {}) => buildQuestions(sources, doc, BUILD);
const find = (questions: FcQuestion[], id: string) => questions.find((q) => q.id === id)!;
function block<K extends FcBlock['kind']>(q: FcQuestion, kind: K) {
  const found = q.blocks.find((b) => b.kind === kind);
  if (!found) throw new Error(`нет блока ${kind}`);
  return found as Extract<FcBlock, { kind: K }>;
}
const pick = (id: string, doc: Doc = {}) => block(find(list(doc), id), 'pick');

describe('главы 4–5: списки по выбору', () => {
  it('выбор сохраняет записанное у оставшихся, а записанное требует подтверждения', () => {
    let doc = pick('schemas').set({}, ['mistrust', 'failure']);
    const field = block(find(list(doc), 'schema-mistrust'), 'texts').fields[0];
    doc = field.set(doc, 'замирает');
    expect(pick('schemas', doc).written?.(doc, 'mistrust')).toBe(true);
    expect(pick('schemas', doc).written?.(doc, 'failure')).toBe(false);
    doc = pick('schemas', doc).set(doc, ['mistrust', 'abandonment']);
    expect(doc.schemas?.main).toEqual([{ schemaId: 'mistrust', experience: 'замирает' }, { schemaId: 'abandonment' }]);
    expect(find(list(doc), 'schema-failure')).toBeUndefined();
  });

  it('копинг у детского режима — один; с ним выбор режима уже «записан»', () => {
    let doc = pick('children').set({}, ['vulnerable_child']);
    const coping = block(find(list(doc), 'child-vulnerable_child'), 'pick');
    doc = coping.set(doc, ['detached_protector']);
    expect(doc.modes?.child?.[0]).toMatchObject({ modeId: 'vulnerable_child', copingModeId: 'detached_protector' });
    expect(doc.modes?.child?.[0].id).toBeTruthy();
    expect(pick('children', doc).written?.(doc, 'vulnerable_child')).toBe(true);
    // выбранный у ребёнка копинг предлагается в списке копингов
    expect(pick('copings', doc).quick[0]).toBe('detached_protector');
  });

  it('свои режимы клиента стоят первыми, их слова — в предложениях', () => {
    expect(pick('children').quick[0]).toBe('enraged_child');
    const doc = pick('critics').set({}, ['punitive_critic']);
    const message = block(find(list(doc), 'critic-punitive_critic'), 'texts').fields[0];
    expect(message.suggest?.[0].text).toBe('ты всё портишь');
  });

  it('копинг: у каждого поля свой заголовок, соседи — плашками; три — без «+ копинг»', () => {
    const one = pick('copings').set({}, ['detached_protector']);
    const question = find(list(one), 'coping-detached_protector');
    const { fields } = block(question, 'texts');
    expect(fields.map((f) => f.title)).toContain('Чем вредит Отстранённый Защитник?');
    expect(question.tabs?.map((t) => t.to)).toEqual(['coping-detached_protector', 'copings']);
    const three = pick('copings').set({}, ['detached_protector', 'compliant_surrenderer', 'self_aggrandiser']);
    expect(find(list(three), 'coping-detached_protector').tabs).toHaveLength(3);
  });

  it('копинг мужского и женского рода: заголовки без согласования с режимом', () => {
    const doc = pick('copings').set({}, ['pollyanna']);
    const titles = block(find(list(doc), 'coping-pollyanna'), 'texts').fields.map((f) => f.title);
    expect(titles).toContain('В чём ценность: Поллианна?');
  });

  it('подсказка про первичные и вторичные — только у первой схемы', () => {
    const doc = pick('schemas').set({}, ['mistrust', 'failure']);
    expect(find(list(doc), 'schema-mistrust').hint).toContain('Первичные');
    expect(find(list(doc), 'schema-failure').hint).toBeUndefined();
  });

  it('Здоровый Взрослый — один вопрос; отвечен, когда отмечена хоть одна сторона или есть пример', () => {
    const questions = list();
    const healthy = find(questions, 'healthy');
    const { rows } = block(healthy, 'levels');
    expect(rows).toHaveLength(8);
    expect(questionFilled(healthy, {})).toBe(false);
    expect(questionFilled(healthy, rows[1].level.set({}, 2))).toBe(true);
    expect(questionFilled(healthy, rows[2].note.set({}, 'пример'))).toBe(true);
  });

  it('спрятанный пример открыт, только если в нём что-то есть', () => {
    const { note } = block(find(list(), 'healthy'), 'levels').rows[1];
    expect(initialOpen([note], '+ пример', {})).toBeNull();
    expect(initialOpen([note], '+ пример', note.set({}, 'плакал на сессии'))).toBe('healthy-feel');
  });
});
