import { describe, expect, it } from 'vitest';
import type { TherapistNote } from '../../api';
import { latestNote, notePreview } from './sessionArchiveModel';

const note = (id: number, date: string, createdAt = '2026-01-01T00:00:00.000Z') =>
  ({ id, date, createdAt, text: '' }) as unknown as TherapistNote;

describe('notePreview', () => {
  it('первое предложение первой строки', () => {
    expect(notePreview('Разбирали отчёт. Судья включился рано.')).toBe('Разбирали отчёт.');
    expect(notePreview('  Знакомство, запрос: тревога\nвторая строка')).toBe('Знакомство, запрос: тревога');
  });
  it('пустой текст — пустая подпись', () => {
    expect(notePreview('')).toBe('');
    expect(notePreview('   ')).toBe('');
  });
});

describe('latestNote', () => {
  it('свежая — по дате, при равной — по времени записи', () => {
    const a = note(1, '2026-11-20'), b = note(2, '2026-11-27'), c = note(3, '2026-11-27', '2026-11-27T10:00:00.000Z');
    expect(latestNote([b, a, c])?.id).toBe(3);
  });
  it('записей нет — свежей нет', () => {
    expect(latestNote([])).toBeNull();
  });
});
