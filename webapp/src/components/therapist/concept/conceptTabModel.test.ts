import { describe, it, expect } from 'vitest';
import type { ConceptGraphModel, GraphModeCard, GraphSchemaCard } from '../../../../../shared/src/therapy/conceptGraph/conceptGraphTypes';
import { conceptTabList, cycleSteps, isConceptEmpty, linkedRecords, needColumns, recordGroups, topRecords } from './conceptTabModel';

const schema = (id: string, belief = '', needIds: string[] = []) => ({ id, name: id, color: '', domain: '', belief, origin: '', needIds, coping: [], empty: !belief }) as GraphSchemaCard;
const mode = (modeId: string, p: Partial<GraphModeCard> = {}) =>
  ({ modeId, name: modeId, alias: '', color: '', lane: 'child', schemas: [], needs: [], manifest: '', strategyHint: '', empty: true, ...p }) as GraphModeCard;
const graph = (p: Partial<ConceptGraphModel> = {}): ConceptGraphModel =>
  ({ lanes: { child: [], critic: [], coping: [], healthy: [] }, schemas: [], sequence: '', gaps: [], modeCount: 0, ...p }) as ConceptGraphModel;

describe('conceptTabModel', () => {
  it('вкладки: числа схем и режимов; «Заметки» — только когда есть прежний текст', () => {
    expect(conceptTabList({ schemas: 2, modes: 0, notes: false }).map((t) => t.id)).toEqual(['brief', 'schemas', 'modes', 'goals']);
    const tabs = conceptTabList({ schemas: 2, modes: 3, notes: true });
    expect(tabs.map((t) => t.id)).toEqual(['brief', 'schemas', 'modes', 'goals', 'notes']);
    expect(tabs[1]).toMatchObject({ count: 2 });
  });

  it('группы записей: у схемы — убеждение, у режима с alias — слова клиента названием и режим под ним', () => {
    const g = graph({ schemas: [schema('failure', 'Я хуже других')], lanes: { child: [], critic: [mode('punitive_critic', { alias: 'Судья', manifest: 'Голос' })], coping: [], healthy: [] } });
    const [s] = recordGroups('schema', [{ id: 'd', name: 'Домен', hue: 0, items: [{ id: 'failure', name: 'Неуспешность' }] }], g);
    expect(s.items[0]).toMatchObject({ title: 'Неуспешность', sub: 'Я хуже других', filled: true, group: 'Домен' });
    const [m] = recordGroups('mode', [{ id: 'critic', name: 'Критики', hue: 0, items: [{ id: 'punitive_critic', name: 'Карающий Критик' }, { id: 'demanding_critic', name: 'Требовательный Критик' }] }], g);
    expect(m.hint).toBe('Карающий Критик · Требовательный Критик');
    expect(m.items[0]).toMatchObject({ name: 'Карающий Критик «Судья»', title: 'Судья', sub: 'Карающий Критик', note: 'Голос', filled: true });
    expect(m.items[1]).toMatchObject({ title: 'Требовательный Критик', sub: 'Критики', filled: false });
  });

  it('топ-3: записи со словами клиента вперёд, показ — в порядке групп', () => {
    const it = (id: string, filled: boolean) => ({ kind: 'schema' as const, id, name: id, title: id, sub: '', note: '', group: '', alias: '', filled });
    const groups = [{ id: 'a', title: '', hint: '', items: [it('a1', false), it('a2', true)] }, { id: 'b', title: '', hint: '', items: [it('b1', false), it('b2', true), it('b3', true)] }];
    expect(topRecords(groups).map((r) => r.id)).toEqual(['a2', 'b2', 'b3']);
    expect(topRecords(groups.slice(0, 1)).map((r) => r.id)).toEqual(['a1', 'a2']);
  });

  it('пусто — нет ни схем, ни режимов, ни текста запроса и целей', () => {
    expect(isConceptEmpty({ schemaIds: [], modeIds: [], currentProblems: ' ', goals: null })).toBe(true);
    expect(isConceptEmpty({ schemaIds: [], modeIds: [], goals: 'цель' })).toBe(false);
    expect(isConceptEmpty({ schemaIds: ['failure'], modeIds: [] })).toBe(false);
  });

  it('цикл режется по стрелкам «→» и «->»; без стрелок — один шаг; пусто — шагов нет', () => {
    expect(cycleSteps('Критика → Судья -> уход в себя')).toEqual(['Критика', 'Судья', 'уход в себя']);
    expect(cycleSteps('замирает')).toEqual(['замирает']);
    expect(cycleSteps('')).toEqual([]);
  });

  it('потребности: блокированы схемами, опора — у здоровых режимов, порядок NEED_ORDER', () => {
    const g = graph({ schemas: [schema('a', '', ['autonomy', 'attachment'])], lanes: { child: [], critic: [], coping: [], healthy: [mode('healthy_adult', { needs: [{ id: 'limits', name: '' }] })] } });
    const { blocked, met } = needColumns(g);
    expect(blocked.map((n) => n.id)).toEqual(['attachment', 'autonomy']);
    expect(met.map((n) => n.id)).toEqual(['limits']);
  });

  it('связи листа: у схемы — режимы, которые её включают; у режима — его схемы', () => {
    const chip = (id: string) => ({ id, name: id, color: '' });
    const g = graph({ lanes: { child: [mode('vulnerable_child', { schemas: [chip('failure')] })], critic: [mode('punitive_critic', { schemas: [chip('failure'), chip('mistrust')] })], coping: [], healthy: [] } });
    expect(linkedRecords({ kind: 'schema', id: 'failure' }, g)).toEqual(['vulnerable_child', 'punitive_critic']);
    expect(linkedRecords({ kind: 'mode', id: 'punitive_critic' }, g)).toEqual(['failure', 'mistrust']);
  });
});
