// @vitest-environment jsdom
// Правило №7 в общем поиске: кризисный запрос — телефоны доверия и вход в «Мне очень плохо», а не «Ничего не нашлось».
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CommandPalette } from './CommandPalette';
import { describeCrisisField } from '../test-support/crisisCardHarness';

const trackEvent = vi.hoisted(() => vi.fn());
const requestCrisisOpen = vi.hoisted(() => vi.fn());
vi.mock('../sections/practice/crisisLaunch', () => ({ requestCrisisOpen }));
vi.mock('../auth/authContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));
vi.mock('../api', () => ({
  reportClientError: vi.fn(),
  api: { trackEvent, listArticles: () => Promise.resolve([]), getTasks: () => Promise.resolve([]), getPlanHistory: () => Promise.resolve([]) },
}));

const type = (value: string) => fireEvent.change(screen.getByRole('combobox'), { target: { value } });
function open() {
  const onNavigate = vi.fn();
  render(<MemoryRouter><CommandPalette onNavigate={onNavigate} onClose={vi.fn()} userRole="CLIENT" /></MemoryRouter>);
  return onNavigate;
}
function search(query: string) {
  const onNavigate = open();
  type(query);
  return onNavigate;
}
const phones = () => screen.queryAllByRole('link', { name: /Позвонить на телефон доверия/ });

beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); });
afterEach(cleanup);

describeCrisisField('webapp/src/components/CommandPalette.tsx', { label: 'запрос в общем поиске', open, enter: type });

describe('CommandPalette — кризисный запрос', () => {
  it('«не хочу жить»: телефоны доверия, без «Ничего не нашлось»; показ считается без текста запроса', () => {
    search('не хочу жить');
    expect(phones().map((a) => a.getAttribute('href'))).toEqual(['tel:88001004994', 'tel:88002000122']);
    expect(screen.queryByText('Ничего не нашлось')).toBeNull();
    expect(screen.getByRole('option', { name: /Мне очень плохо/ })).toBeTruthy();
    expect(trackEvent).toHaveBeenCalledWith('crisis_card_shown', { surface: 'search' });
    expect(JSON.stringify(trackEvent.mock.calls)).not.toContain('жить');
  });

  it.each(['мне плохо', 'паника', 'помощь'])('«%s»: Enter открывает «Мне очень плохо»; в «Недавнее» не пишется', (q) => {
    const onNavigate = search(q);
    expect(phones()).toHaveLength(0);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
    expect(requestCrisisOpen).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('more');
    expect(localStorage.getItem('search_recent')).toBeNull();
  });

  it('Enter на номере звонит, а не открывает строку', () => {
    search('не хочу жить');
    fireEvent.keyDown(phones()[0], { key: 'Enter' });
    expect(requestCrisisOpen).not.toHaveBeenCalled();
  });
});
