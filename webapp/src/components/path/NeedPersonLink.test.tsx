// @vitest-environment jsdom
// «Мне нужен человек»: телефоны доверия и путь к специалисту в одном листе.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NeedPersonLink } from './NeedPersonLink';
import { api } from '../../api';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() } }));
vi.mock('../therapy/TalkSheet', () => ({ TalkSheet: () => <div data-testid="talk-sheet" /> }));

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const open = () => {
  render(<MemoryRouter><NeedPersonLink /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Мне нужен человек' }));
};

describe('NeedPersonLink', () => {
  it('без терапевта: телефоны доверия и «Поговорить со специалистом»; событие в статистику', async () => {
    open();
    expect(screen.getByText('8-800-100-49-94')).toBeTruthy();
    expect(screen.getByText('8-800-2000-122')).toBeTruthy();
    expect(api.trackEvent).toHaveBeenCalledWith('therapy_nudge', expect.objectContaining({ place: 'need_person', action: 'shown' }));
    fireEvent.click(screen.getByRole('button', { name: 'Поговорить со специалистом' }));
    expect(await screen.findByTestId('talk-sheet')).toBeTruthy();
  });

  it('без терапевта — честно: что можно самостоятельно и когда нужен специалист', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Что можно самостоятельно, а когда нужен специалист' }));
    expect(screen.getByText('Приложение не заменяет терапию.')).toBeTruthy();
  });

  it('со своим терапевтом и каналом — ссылка на него', () => {
    localStorage.setItem('therapy_contact_url', 'https://t.me/x');
    localStorage.setItem('therapy_contact_name', 'терапевту');
    open();
    expect(screen.getByRole('link', { name: 'Написать терапевту' }).getAttribute('href')).toBe('https://t.me/x');
    expect(screen.queryByRole('button', { name: /когда нужен специалист/ })).toBeNull();
  });
});
