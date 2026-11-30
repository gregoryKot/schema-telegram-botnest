import { describe, it, expect } from 'vitest';
import { groupMoreRows, showTasksRow, tasksRowSub } from './moreGroups';

const row = (id: string, phoneOnly = false) => ({ id, phoneOnly });
const CLIENT = ['schemas', 'journey', 'practice', 'tasks', 'talk', 'profile', 'settings', 'why'];

describe('groupMoreRows', () => {
  it('клиент: три группы по смыслу и служебная строка (compact) последней', () => {
    const g = groupMoreRows(CLIENT.map(id => row(id)));
    expect(g.map(x => [x.title, x.rows.map(r => r.id), x.compact])).toEqual([
      ['Понять себя', ['schemas', 'journey'], false],
      ['Делать', ['practice', 'tasks'], false],
      ['Терапевт', ['talk'], false],
      ['Настройки и помощь', ['profile', 'settings', 'why'], true],
    ]);
  });

  it('пустая группа выпадает, неизвестная строка не теряется — уходит в последнюю', () => {
    const g = groupMoreRows([row('why'), row('cabinet'), row('new')]);
    expect(g.map(x => x.id)).toEqual(['therapist', 'help']);
    expect(g[1].rows.map(r => r.id)).toEqual(['why', 'new']);
  });

  it('группа только из телефонных строк помечена phoneOnly', () => {
    const g = groupMoreRows([row('practice', true), row('schemas', true), row('journey')]);
    expect(g.find(x => x.id === 'do')!.phoneOnly).toBe(true);
    expect(g.find(x => x.id === 'grow')!.phoneOnly).toBe(false);
  });
});

describe('showTasksRow', () => {
  it('строка «Задания» — при своём терапевте или новых заданиях', () => {
    expect(showTasksRow(false, 0)).toBe(false);
    expect(showTasksRow(true, 0)).toBe(true);
    expect(showTasksRow(false, 2)).toBe(true);
  });
});

describe('tasksRowSub', () => {
  it('«от терапевта» — только при подключённом терапевте', () => {
    expect(tasksRowSub(true)).toMatch(/терапевт/);
    expect(tasksRowSub(false)).not.toMatch(/терапевт/);
  });
});
