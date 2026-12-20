// @vitest-environment jsdom
// Черновик «Новой заметки» живёт под кодом карточки клиента и стирается после сохранения.
import { beforeEach, describe, expect, it } from 'vitest';
import { saveDraftAt } from '../utils/drafts';
import { clearNoteDraft, restoreNoteDraft } from './noteDraft';

const KEY = 'therapist_note_draft_ghjkmnpq';

beforeEach(() => localStorage.clear());

describe('черновик заметки: ключ по коду карточки', () => {
  it('черновик под кодом читается, другого клиента — пустой', () => {
    saveDraftAt(KEY, { text: 'недописанное', planIds: [3] });
    const d = restoreNoteDraft('ghjkmnpq');
    expect(d.text).toBe('недописанное');
    expect(d.planIds).toEqual([3]);
    expect(restoreNoteDraft('abcdefgh').text).toBe('');
  });

  it('после сохранения заметки черновика нет', () => {
    saveDraftAt(KEY, { text: 'новое' });
    clearNoteDraft('ghjkmnpq');
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(restoreNoteDraft('ghjkmnpq').text).toBe('');
  });
});
