import { describe, it, expect } from 'vitest';
import { cycleLines, cycleSteps, matchRecord } from './conceptCycleModel';
import type { RecordGroup, RecordItem } from './conceptTabModel';

const item = (kind: RecordItem['kind'], id: string, term: string, p: Partial<RecordItem> = {}): RecordItem =>
  ({ kind, id, term, name: term, title: term, sub: '', note: '', group: '', alias: '', filled: false, ...p });
const group = (...items: RecordItem[]): RecordGroup[] => [{ id: 'g', title: 'Группа', hint: '', items }];

const abandonment = item('schema', 'abandonment', 'Покинутость / Нестабильность');
const child = item('mode', 'abandoned_child', 'Покинутый Ребёнок', { alias: 'Маленькая Аня' });
const critic = item('mode', 'punitive_critic', 'Карающий Критик', { alias: 'Судья' });

describe('conceptCycleModel', () => {
  it('шаг узнаёт запись целиком: название, часть через «/», слова клиента; ё = е, кавычки и регистр не мешают', () => {
    const all = [abandonment, child, critic, item('mode', 'a', 'Ребёнок')];
    expect(matchRecord('покинутость', all)?.id).toBe('abandonment');
    expect(matchRecord('Покинутый ребенок', all)?.id).toBe('abandoned_child');
    expect(matchRecord('«Судья»', all)?.id).toBe('punitive_critic');
    expect(matchRecord('уход в себя', all)).toBeNull();
  });

  it('шаг с другими словами остаётся как написан: название не съедает остальное', () => {
    expect(cycleLines('Покинутый ребенок плачет → «Судья» ругает за слёзы -> судья', group(child, critic)))
      .toEqual(['Покинутый ребенок плачет → «Судья» ругает за слёзы → Карающий Критик']);
  });

  it('шаги режутся по «→» и «->»', () => {
    expect(cycleSteps('Критика → Судья -> уход в себя')).toEqual(['Критика', 'Судья', 'уход в себя']);
    expect(cycleSteps('замирает')).toEqual(['замирает']);
  });

  it('строки: узнанный шаг — названием записи, прочее как написано; пустые строки отброшены', () => {
    expect(cycleLines('судья -> маленькая аня\n\n  критика → уход в себя ', group(child, critic)))
      .toEqual(['Карающий Критик → Покинутый Ребёнок', 'критика → уход в себя']);
    expect(cycleLines('', group(child))).toEqual([]);
    expect(cycleLines(null, [])).toEqual([]);
  });
});
