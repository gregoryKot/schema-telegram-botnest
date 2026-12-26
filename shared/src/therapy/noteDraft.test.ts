// @vitest-environment jsdom
// Черновик «Новой заметки» живёт под кодом карточки клиента и стирается после сохранения.
import { beforeEach, describe, expect, it } from 'vitest';
import { saveDraftAt } from '../utils/drafts';
import { clearNoteDraft, restoreNoteDraft } from './noteDraft';

const KEY = 'therapist_note_draft_ghjkmnpq';

beforeEach(() => localStorage.clear());

describe('черновик заметки: ключ по коду карточки', () => {
  it('черновик под кодом читается, другого клиента — пустой', () => {
    saveDraftAt(KEY, { text: 'недописанное', donePlanIds: [3] });
    const d = restoreNoteDraft('ghjkmnpq');
    expect(d.text).toBe('недописанное');
    expect(d.donePlanIds).toEqual([3]);
    expect(restoreNoteDraft('abcdefgh').text).toBe('');
  });

  it('старый черновик с planIds читается, отметки из него не берутся', () => {
    saveDraftAt(KEY, { text: 'старое', planIds: [3] });
    expect(restoreNoteDraft('ghjkmnpq')).toEqual({
      text: 'старое',
      date: '',
      work: [],
      donePlanIds: [],
    });
  });

  it('после сохранения заметки черновика нет', () => {
    saveDraftAt(KEY, { text: 'новое' });
    clearNoteDraft('ghjkmnpq');
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(restoreNoteDraft('ghjkmnpq').text).toBe('');
  });
});
