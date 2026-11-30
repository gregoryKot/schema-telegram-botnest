import { describe, it, expect } from 'vitest';
import { planAdviceCount } from './planAdviceCount';

const item = (sourceAddress: string | null) => ({ sourceAddress, source: null });

describe('planAdviceCount', () => {
  it('считает пункты записи по любому разделу, чужие и свои не считает', () => {
    const items = [item('schema:failure/coping.surrender'), item('schema:failure/when'), item('mode:failure/when'), item('schema:abandonment/when'), item(null)];
    expect(planAdviceCount(items, 'schema', 'failure')).toBe(2);
    expect(planAdviceCount(items, 'mode', 'failure')).toBe(1);
    expect(planAdviceCount(items, 'concern', 'bpd')).toBe(0);
  });

  it('старый источник (вид/id/поле) считается по переведённому адресу', () => {
    const legacy = { sourceAddress: null, source: { kind: 'schema', id: 'failure', field: 'when' } } as never;
    expect(planAdviceCount([legacy], 'schema', 'failure')).toBe(1);
  });

  it('пустой план — ноль', () => {
    expect(planAdviceCount([], 'schema', 'failure')).toBe(0);
  });
});
