import { sanitizeMeta } from './analytics-meta.sanitize';
import { PLAN_ADDED_SOURCE_KINDS } from '../analytics/plan-source-kinds';

const base = { rubric: 'safety', fromGuide: true };

describe('sanitizeMeta: sourceKind пункта плана', () => {
  it('пропускает каждый вид раздела из списка', () => {
    for (const sourceKind of PLAN_ADDED_SOURCE_KINDS) {
      expect(
        sanitizeMeta('therapy_plan_item_added', { ...base, sourceKind }),
      ).toEqual({ ...base, sourceKind });
    }
  });

  it('чужой вид отбрасывается, остальная meta остаётся', () => {
    expect(
      sanitizeMeta('therapy_plan_item_added', {
        ...base,
        sourceKind: 'текст про маму',
      }),
    ).toEqual(base);
    expect(sanitizeMeta('therapy_plan_item_added', base)).toEqual(base);
  });
});
