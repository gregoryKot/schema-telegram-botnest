// Объект карточки в адресе (clientObjectParam.ts): разбор, сборка и адрес перехода к объекту.
import { describe, it, expect } from 'vitest';
import { objectIdFromSearch, withObjectId, cardObjectHref } from './clientObjectParam';

describe('objectIdFromSearch', () => {
  it('id записи и пункта — по имени параметра целиком', () => {
    expect(objectIdFromSearch('?session=12', 'session')).toBe(12);
    expect(objectIdFromSearch('?layout=phases&item=7', 'item')).toBe(7);
    expect(objectIdFromSearch('?xsession=12', 'session')).toBeNull();
    expect(objectIdFromSearch('?session_old=12', 'session')).toBeNull();
    expect(objectIdFromSearch('?item=7', 'session')).toBeNull();
  });
  it('не число, ноль, пусто — null', () => {
    for (const s of ['', '?session=', '?session=abc', '?session=0', '?session=-3', '?session=1e3', '?session=5x']) {
      expect(objectIdFromSearch(s, 'session')).toBeNull();
    }
  });
});

describe('withObjectId', () => {
  it('ставит и снимает параметр, прочие остаются', () => {
    expect(withObjectId('', 'session', 3)).toBe('?session=3');
    expect(withObjectId('?layout=phases', 'item', 9)).toBe('?layout=phases&item=9');
    expect(withObjectId('?session=3', 'session', 4)).toBe('?session=4');
    expect(withObjectId('?session=3', 'session', null)).toBe('');
    expect(withObjectId('?layout=phases&item=9', 'item', null)).toBe('?layout=phases');
  });
});

describe('cardObjectHref', () => {
  it('вкладка с объектом у той же карточки; раскладка плана сохраняется, чужой объект — нет', () => {
    expect(cardObjectHref('/cabinet/abcdefgh/sessions', '?session=2&layout=phases', 'plan', 5))
      .toEqual({ pathname: '/cabinet/abcdefgh/plan', search: '?layout=phases&item=5' });
    expect(cardObjectHref('/cabinet/-16/tasks', '', 'sessions', 8)).toEqual({ pathname: '/cabinet/-16/sessions', search: '?session=8' });
  });
  it('не карточка или у вкладки нет объекта — null', () => {
    expect(cardObjectHref('/cabinet', '', 'plan', 1)).toBeNull();
    expect(cardObjectHref('/cabinet/today', '', 'plan', 1)).toBeNull();
    expect(cardObjectHref('/cabinet/abcdefgh', '', 'concept', 1)).toBeNull();
  });
});
