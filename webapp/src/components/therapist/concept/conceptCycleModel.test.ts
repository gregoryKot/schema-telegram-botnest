import { describe, it, expect } from 'vitest';
import { cycleCards, matchRecord, recordWords } from './conceptCycleModel';
import type { RecordGroup, RecordItem } from './conceptTabModel';

const item = (kind: RecordItem['kind'], id: string, term: string, p: Partial<RecordItem> = {}): RecordItem =>
  ({ kind, id, term, name: term, title: term, sub: '', note: '', group: '', alias: '', filled: false, ...p });
const group = (...items: RecordItem[]): RecordGroup[] => [{ id: 'g', title: 'Группа', hint: '', items }];

const abandonment = item('schema', 'abandonment', 'Покинутость / Нестабильность', { note: 'Близкие рано или поздно уходят' });
const failure = item('schema', 'failure', 'Неуспешность');
const child = item('mode', 'abandoned_child', 'Покинутый Ребёнок', { alias: 'Маленькая Аня', note: 'страх, слёзы' });
const critic = item('mode', 'punitive_critic', 'Карающий Критик', { alias: 'Судья' });
const control = item('mode', 'overcontroller', 'Гиперконтролёр');

describe('conceptCycleModel', () => {
  it('шаг узнаёт запись по названию, его части через «/» и словам клиента; ё = е, регистр не важен', () => {
    const all = [abandonment, failure, child, critic, control];
    expect(matchRecord('покинутость', all)?.id).toBe('abandonment');
    expect(matchRecord('Покинутый ребенок плачет', all)?.id).toBe('abandoned_child');
    expect(matchRecord('«Судья» ругает', all)?.id).toBe('punitive_critic');
    expect(matchRecord('Критика', all)).toBeNull();
    expect(matchRecord('уход в себя', all)).toBeNull();
  });

  it('из двух совпадений выигрывает более длинное слово', () => {
    const short = item('mode', 'a', 'Ребёнок');
    expect(matchRecord('Покинутый Ребёнок', [short, child])?.id).toBe('abandoned_child');
  });

  it('слова клиента: «псевдоним» и проявление режима, убеждение схемы', () => {
    expect(recordWords(child)).toBe('«Маленькая Аня»: страх, слёзы');
    expect(recordWords(abandonment)).toBe('Близкие рано или поздно уходят');
    expect(recordWords(failure)).toBe('');
  });

  it('триггер → схема → режим → реакция: подписи, оттенок у узнанных, ссылка на запись', () => {
    const cards = cycleCards(['Близкий не отвечает', 'Покинутость', 'Маленькая Аня', 'Гиперконтролёр'], group(abandonment), group(child, control));
    expect(cards.map((c) => c.label)).toEqual(['Триггер', 'Схема', 'Режим', 'Реакция']);
    expect(cards.map((c) => c.title)).toEqual(['Близкий не отвечает', 'Покинутость / Нестабильность', 'Покинутый Ребёнок', 'Гиперконтролёр']);
    expect(cards[0]).toMatchObject({ look: null, ref: null, sub: '' });
    expect(cards[1].look?.hue).toBeTypeOf('number');
    expect(cards[2]).toMatchObject({ sub: '«Маленькая Аня»: страх, слёзы', ref: { kind: 'mode', id: 'abandoned_child' } });
  });

  it('узнанный шаг без слов клиента держит свой текст, если он длиннее названия; неузнанные в середине — «Шаг»', () => {
    const cards = cycleCards(['Неуспешность давит', 'пауза', 'уход в себя'], group(failure), []);
    expect(cards.map((c) => c.label)).toEqual(['Схема', 'Шаг', 'Реакция']);
    expect(cards[0].sub).toBe('Неуспешность давит');
    expect(cycleCards(['Неуспешность'], group(failure), [])[0].sub).toBe('');
  });

  it('один режим последним шагом — «Режим», а не «Реакция»', () => {
    expect(cycleCards(['Критика', 'Судья'], [], group(critic)).map((c) => c.label)).toEqual(['Триггер', 'Режим']);
  });
});
