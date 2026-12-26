import { describe, expect, it } from 'vitest';
import { TASK_OPTIONS } from '../components/taskCreate/taskOptions';
import { taskSheets } from './taskSheets';

describe('задание → печатный лист', () => {
  it('у каждого задания из списка назначения есть лист', () => {
    const without = TASK_OPTIONS.filter((o) => taskSheets({ type: o.type, text: o.type === 'custom' ? 'Позвонить другу' : '' }).length === 0);
    expect(without.map((o) => o.type)).toEqual([]);
  });

  it('тест схем и пустое своё задание — без листа', () => {
    expect(taskSheets({ type: 'ysq_test', text: '' })).toEqual([]);
    expect(taskSheets({ type: 'custom', text: '  ' })).toEqual([]);
  });

  it('карточка схемы из задания — лист этой схемы', () => {
    expect(taskSheets({ type: 'schema_intro', text: 'mistrust' })[0].request).toEqual({ id: 'schema', schemaId: 'mistrust' });
  });
});
