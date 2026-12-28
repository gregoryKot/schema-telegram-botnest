// @vitest-environment jsdom
// Плитка «Тёплых слов»: убранный ответ уходит и с неё; кризисная фраза не показывается как поддержка.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WarmWordsCard } from './WarmWordsCard';
import { useAboutMe } from '../../../../shared/src/portrait/useAboutMe';
import { api } from '../../api';

vi.mock('../../api', () => {
  const empty = () => vi.fn().mockResolvedValue([]);
  return {
    api: {
      getProfile: vi.fn().mockReturnValue(new Promise(() => {})), getYsqHistory: empty(), getSchemaDiary: empty(),
      getModeDiary: empty(), getModeNotes: empty(), getPhraseChecks: empty(),
      getSelfAnswers: vi.fn().mockResolvedValue([
        { id: 3, modeId: 'detached_protector', text: 'Я не хочу жить', createdAt: '2026-01-22T00:00:00.000Z' },
        { id: 2, modeId: 'detached_protector', text: 'Это можно чувствовать', createdAt: '2026-01-21T00:00:00.000Z' },
        { id: 1, modeId: 'detached_protector', text: 'Спешить некуда', createdAt: '2026-01-20T00:00:00.000Z' },
      ]),
      deleteSelfAnswer: vi.fn().mockResolvedValue({}),
      trackEvent: vi.fn(),
    },
    reportClientError: vi.fn(),
  };
});
afterEach(cleanup);

function Tile() {
  const about = useAboutMe(api);
  return <WarmWordsCard items={about.warmWordsItems} onRemoved={about.dropSelfAnswer} />;
}

describe('WarmWordsCard', () => {
  it('кризисной фразы нет ни на плитке, ни в списке; убрал → нет на плитке, число меньше', async () => {
    render(<MemoryRouter><Tile /></MemoryRouter>);
    await act(async () => {});
    expect(screen.getByText('«Это можно чувствовать»')).toBeTruthy();
    expect(screen.getByText('2 фразы')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Мои тёплые слова/ }));
    await screen.findByText('Спешить некуда');
    expect(screen.queryByText(/не хочу жить/)).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'Убрать эту фразу' })[0]);
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Убрать' })); });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(await screen.findByText('1 фраза')).toBeTruthy();
    expect(screen.queryByText(/Это можно чувствовать/)).toBeNull();
    expect(screen.getByText('«Спешить некуда»')).toBeTruthy();
  });
});
