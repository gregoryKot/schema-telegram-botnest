// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isRecord, parseJsonAs, readLocalJson } from './localJson';
import { loadDraftAt } from './drafts';
import { loadLocal, STORAGE_KEY } from '../flashcard/modes';
import { loadQuickDraft } from '../case/quick/caseQuickDraft';
import { isSavedAnswers } from '../hooks/ysqSavedAnswers';

beforeEach(() => localStorage.clear());

describe('readLocalJson', () => {
  it.each(['{битый', '[1]', '"строка"', 'null'])(
    '%s → значение по умолчанию',
    (raw) => {
      localStorage.setItem('k', raw);
      expect(readLocalJson('k', isRecord, 'нет')).toBe('нет');
    },
  );

  it('нет ключа → значение по умолчанию, своя форма → значение', () => {
    expect(readLocalJson('k', isRecord, null)).toBeNull();
    expect(parseJsonAs('{"a":1}', isRecord, null)).toEqual({ a: 1 });
  });

  it('недоступное хранилище → значение по умолчанию', () => {
    const spy = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });
    expect(readLocalJson('k', isRecord, null)).toBeNull();
    spy.mockRestore();
  });
});

describe('чужая форма в читателях', () => {
  it('черновик дневника: без data — нет черновика', () => {
    localStorage.setItem('d', '{"startedAt":"2026-01-01"}');
    expect(loadDraftAt('d')).toBeNull();
    localStorage.setItem('d', '{"startedAt":"2026-01-01","data":{"a":1}}');
    expect(loadDraftAt('d')?.data).toEqual({ a: 1 });
  });

  it('карточки: не список — пусто, чужая запись отбрасывается одна', () => {
    localStorage.setItem(STORAGE_KEY, '{"a":1}');
    expect(loadLocal()).toEqual([]);
    const card = {
      id: '1',
      date: 'd',
      mode: 'm',
      reflection: '',
      needId: 'play',
      action: '',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify([card, { id: 2 }, null]));
    expect(loadLocal()).toEqual([card]);
  });

  it('черновик разбора: чужой тип поля или шаг — нет черновика, старый неполный — есть', () => {
    const key = 'diary_draft_case_quick';
    for (const raw of [
      '{"step":"x"}',
      '{"step":"feel","bodyChipIds":"a"}',
      '{"step":"feel","gateId":"x"}',
      '[]',
    ]) {
      localStorage.setItem(key, raw);
      expect(loadQuickDraft()).toBeNull();
    }
    localStorage.setItem(key, '{"step":"feel","scene":"s","gateId":null}');
    expect(loadQuickDraft()?.scene).toBe('s');
  });

  it('YSQ: ответы чужой длины не берутся', () => {
    expect(isSavedAnswers({ answers: [1, 2] })).toBe(false);
  });
});
