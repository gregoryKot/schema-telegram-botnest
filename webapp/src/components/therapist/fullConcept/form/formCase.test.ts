import { describe, expect, it } from 'vitest';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { Doc } from '../fcTypes';
import { FORM_CHAPTERS } from './formChapters';
import { formCase, therapyLength } from './formCase';
import { tabModes, tabModeText } from './formTab';
import { changedTab, joinSaveState } from './useFormDoc';

const plan = (rubric: PlanItem['rubric'], status: PlanItem['status'], text: string) => ({ rubric, status, text }) as PlanItem;
const text = (d: Doc, items: PlanItem[] = []) => JSON.stringify(formCase(d, items).parts);

describe('formCase', () => {
  it('пустое не показывает, заполненное раскладывает по главам и по порядку', () => {
    expect(formCase({}, []).parts).toEqual([]);
    const d: Doc = {
      person: { age: '34' }, work: { problem: 'Гипотеза', hard: 'Спешу' }, supervision: { items: [{ id: 's1', date: '2026-12-29', request: 'Как не спасать?', advice: 'Держать паузу' }] },
      tab: { currentProblems: 'Говорить о чувствах', schemaIds: ['mistrust'], modeIds: ['vulnerable_child', 'punitive_critic'], unmetNeeds: 'Забота' },
    };
    const parts = formCase(d, []).parts;
    expect(parts.map((p) => p.id)).toEqual(FORM_CHAPTERS.map((c) => c.id).filter((id) => id !== 'f-life'));
    for (const t of ['34', 'Гипотеза', 'Спешу', 'Как не спасать?', 'Держать паузу', 'Говорить о чувствах', 'Забота']) expect(text(d)).toContain(t);
  });

  it('план и сделанное берутся из «Плана работы», пока терапевт не написал своё', () => {
    const items = [plan('cognitive', 'done', 'Карточка'), plan('experiential', 'active', 'Стулья'), plan('behavioral', 'dropped', 'Брошено')];
    expect(text({}, items)).toContain('Карточка');
    expect(text({}, items)).toContain('Стулья');
    expect(text({}, items)).not.toContain('Брошено');
    expect(text({ work: { doneCognitive: 'Своими словами' } }, items)).not.toContain('Карточка');
  });

  it('сколько в терапии: чего нет, о том молчим', () => {
    expect(therapyLength('2026-07-30', 18, '2026-12-29')).toBe('4 месяца, 18 сессий');
    expect(therapyLength('2026-12-20', 1, '2026-12-29')).toBe('меньше месяца, 1 сессия');
    expect(therapyLength('2027-02-01', 0, '2026-12-29')).toBe('');
    expect(therapyLength(null, 2)).toBe('2 сессии');
  });
});

describe('поля вкладки', () => {
  it('выбор режимов одной группы не трогает остальные и свои режимы терапевта', () => {
    const critics = tabModes(['critic']);
    const d = critics.set({ tab: { modeIds: ['vulnerable_child', 'custom:1', 'punitive_critic'] } }, ['demanding_critic']);
    expect(d.tab?.modeIds).toEqual(['vulnerable_child', 'custom:1', 'demanding_critic']);
  });

  it('текст о режиме дописывается в его связь, остальное в ней на месте', () => {
    const link = { modeId: 'punitive_critic', alias: 'Судья', schemaIds: ['mistrust'], needIds: [], origin: 'отец', manifest: '', strategy: 'спорить' };
    const d = tabModeText('punitive_critic', 'manifest').set({ tab: { modeLinks: [link] } }, 'Ты никто');
    expect(d.tab?.modeLinks).toEqual([{ ...link, manifest: 'Ты никто' }]);
  });

  it('во вкладку уходит только изменённое; ошибка любой записи видна', () => {
    const modeIds = ['a'];
    expect(changedTab({ goals: 'x', modeIds }, { goals: 'y', modeIds })).toEqual({ goals: 'y' });
    expect(joinSaveState('saved', 'error')).toBe('error');
    expect(joinSaveState('idle', 'idle')).toBe('idle');
  });
});
