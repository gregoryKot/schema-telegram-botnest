import { describe, expect, it } from 'vitest';
import { mapsLinkRow, planLinkRow } from './overviewLinksModel';

describe('planLinkRow', () => {
  it('грузится — строки нет; сбой — только переход', () => {
    expect(planLinkRow(null, false)).toBeNull();
    expect(planLinkRow(null, true)).toEqual({ text: 'План работы', link: 'Открыть план →' });
  });
  it('пустой план (и только снятые) — приглашение', () => {
    expect(planLinkRow([], false)?.link).toBe('Составить план →');
    expect(planLinkRow([{ status: 'dropped' }], false)?.text).toBe('Плана работы пока нет');
  });
  it('считает пункты без снятых и те, что в работе', () => {
    const items = [{ status: 'active' }, { status: 'planned' }, { status: 'done' }, { status: 'dropped' }];
    expect(planLinkRow(items, false)?.text).toBe('В плане 3 пункта, в работе 1');
    expect(planLinkRow([{ status: 'planned' }], false)?.text).toBe('В плане 1 пункт');
  });
});

describe('mapsLinkRow', () => {
  it('нет карт или не узнали — строки нет', () => {
    expect(mapsLinkRow(0)).toBeNull();
    expect(mapsLinkRow(null)).toBeNull();
  });
  it('есть карты — число и переход', () => {
    expect(mapsLinkRow(2)).toEqual({ text: '2 карты режимов', link: 'Открыть карты →' });
  });
});
