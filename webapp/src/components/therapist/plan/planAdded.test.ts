import { describe, expect, it } from 'vitest';
import type { TherapyClientSummary } from '../../../api';
import { planAddedInfo } from './planAdded';

const c = (telegramId: number, name: string, urlCode?: string) => ({ telegramId, name, clientAlias: null, urlCode }) as unknown as TherapyClientSummary;
const clients = [c(11, 'Анна', 'abcdefgh'), c(12, 'Борис'), c(13, 'Вера')];

describe('planAddedInfo — подтверждение «Добавлено в план»', () => {
  it('одному клиенту: имя в заголовке и адрес его вкладки «План работы» по коду', () => {
    expect(planAddedInfo(clients, ['11'])).toEqual({ title: 'Добавлено в план: Анна', planPath: '/cabinet/abcdefgh/plan' });
  });
  it('без кода адрес строится по id', () => {
    expect(planAddedInfo(clients, ['12']).planPath).toBe('/cabinet/12/plan');
  });
  it('нескольким: имена через запятую, ссылки нет', () => {
    expect(planAddedInfo(clients, ['11', '13'])).toEqual({ title: 'Добавлено в план: Анна, Вера', planPath: null });
  });
  it('список клиентов не пришёл: заголовок без имён и без ссылки', () => {
    expect(planAddedInfo(null, ['11'])).toEqual({ title: 'Добавлено в план', planPath: null });
    expect(planAddedInfo(undefined, ['11']).planPath).toBeNull();
  });
});
