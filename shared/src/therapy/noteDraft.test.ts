// @vitest-environment jsdom
// Т8 (Б): черновик «Новой заметки» живёт под кодом карточки клиента. Черновик, записанный до
// кода под id, не теряется и не всплывает после сохранения: при чтении он переезжает под код.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { saveDraftAt } from '../utils/drafts';
import { clearNoteDraft, restoreNoteDraft } from './noteDraft';
import { forgetClientCodes, withClientCodes } from './clientCodes';

const OLD = 'therapist_note_draft_-57';
const NEW = 'therapist_note_draft_ghjkmnpq';
const known = () => withClientCodes([{ telegramId: -57, urlCode: 'ghjkmnpq' }]);

beforeEach(() => localStorage.clear());
afterEach(() => forgetClientCodes());

describe('черновик заметки: ключ по коду карточки', () => {
  it('старый черновик по id читается и переезжает под код', () => {
    saveDraftAt(OLD, { text: 'недописанное', planIds: [3] });
    known();
    const d = restoreNoteDraft(-57);
    expect(d.text).toBe('недописанное');
    expect(d.planIds).toEqual([3]);
    expect(localStorage.getItem(OLD)).toBeNull();
    expect(localStorage.getItem(NEW)).toContain('недописанное');
  });

  it('после сохранения заметки нет ни старого, ни нового черновика', () => {
    saveDraftAt(OLD, { text: 'старое' });
    saveDraftAt(NEW, { text: 'новое' });
    known();
    clearNoteDraft(-57);
    expect([localStorage.getItem(OLD), localStorage.getItem(NEW)]).toEqual([
      null,
      null,
    ]);
    expect(restoreNoteDraft(-57).text).toBe('');
  });

  it('черновик под кодом важнее старого', () => {
    saveDraftAt(OLD, { text: 'старое' });
    saveDraftAt(NEW, { text: 'новое' });
    known();
    expect(restoreNoteDraft(-57).text).toBe('новое');
  });

  // Контрольный образец: код неизвестен — ключ остаётся по id, черновик на месте.
  it('кода нет — черновик по id не трогается', () => {
    saveDraftAt(OLD, { text: 'по id' });
    expect(restoreNoteDraft(-57).text).toBe('по id');
    expect(localStorage.getItem(OLD)).toContain('по id');
  });
});
