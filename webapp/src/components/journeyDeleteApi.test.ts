// @vitest-environment jsdom
// Удаление карточки «Мне плохо» из «Моего пути» сбрасывает локальное зеркало schema_flashcards.
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({ api: { deleteFlashcard: vi.fn(), deleteLetter: vi.fn(), deleteBeliefCheck: vi.fn(), trackEvent: vi.fn() } }));
import { api } from '../api';
import { deleteApi } from './journeyDeleteApi';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

describe('deleteApi', () => {
  beforeEach(() => { vi.clearAllMocks(); localStorage.setItem('schema_flashcards', '[{"id":"1"}]'); });

  it('успешное удаление карточки чистит зеркало', async () => {
    mockApi.deleteFlashcard.mockResolvedValue({});
    await deleteApi.deleteFlashcard(5);
    expect(localStorage.getItem('schema_flashcards')).toBeNull();
  });

  it('отказ сервера оставляет зеркало', async () => {
    mockApi.deleteFlashcard.mockRejectedValue(new Error('x'));
    await expect(deleteApi.deleteFlashcard(5)).rejects.toThrow();
    expect(localStorage.getItem('schema_flashcards')).not.toBeNull();
  });
});
