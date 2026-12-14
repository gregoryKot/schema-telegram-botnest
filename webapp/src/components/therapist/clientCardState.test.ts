// Ветки вида «карточка клиента» (clientCardState.ts): карточка — только для
// клиента из адреса; пока список грузится — скелетон; сбой ≠ «не найден».
import { describe, it, expect } from 'vitest';
import { clientCardState } from './clientCardState';
import type { TherapyClientSummary } from '../../api';

const c = (urlCode: string) => ({ urlCode }) as TherapyClientSummary;
const A = 'abcdefgh';
const B = 'qrspnmkj';
const base = { loading: false, loadFailed: false, clients: [c(A), c(B)], selected: null };

describe('clientCardState', () => {
  it('выбран клиент из адреса — карточка', () => {
    expect(clientCardState({ ...base, selected: c(A), openClientRef: A })).toBe('card');
  });

  it('в адресе другой код, чем у выбранного: есть в списке — скелетон, нет — «не найден»', () => {
    expect(clientCardState({ ...base, selected: c(A), openClientRef: B })).toBe('loading');
    expect(clientCardState({ ...base, selected: c(A), openClientRef: 'bbbbbbbb' })).toBe('missing');
  });

  it('старый числовой адрес больше не открывает карточку', () => {
    expect(clientCardState({ ...base, selected: c(A), openClientRef: '-57' })).toBe('missing');
  });

  it('список ещё грузится — скелетон, а не «не найден»', () => {
    expect(clientCardState({ ...base, loading: true, clients: [], openClientRef: 'bbbbbbbb' })).toBe('loading');
  });

  it('сбой загрузки списка — failed, а не missing', () => {
    expect(clientCardState({ ...base, loadFailed: true, clients: [], openClientRef: A })).toBe('failed');
  });

  it('удалённый клиент (нет в списке, выбор сброшен) — missing', () => {
    expect(clientCardState({ ...base, clients: [c(B)], openClientRef: A })).toBe('missing');
  });

  it('без id в адресе решает выбор', () => {
    expect(clientCardState({ ...base, selected: c(B) })).toBe('card');
    expect(clientCardState({ ...base, loading: true })).toBe('loading');
    expect(clientCardState({ ...base })).toBe('missing');
  });
});
