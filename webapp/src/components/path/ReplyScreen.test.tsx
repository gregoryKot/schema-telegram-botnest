// @vitest-environment jsdom
// «Ответить себе»: выбор фразы или свои слова, пропуск, кризисный текст и сбой сохранения.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ReplySheet } from './ReplyScreen';
import { api } from '../../api';
import { describeCrisisField } from '../../test-support/crisisCardHarness';

vi.mock('../../api', () => ({
  api: { createSelfAnswer: vi.fn(), trackEvent: vi.fn().mockResolvedValue(undefined) },
  reportClientError: vi.fn(),
}));
vi.mock('./usePathStep', () => ({ usePathStep: () => ({ step: 3 }) }));
vi.mock('./NeedPersonLink', () => ({ NeedPersonLink: () => null }));

const create = vi.mocked(api.createSelfAnswer);
const events = () => vi.mocked(api.trackEvent).mock.calls.map((c) => (c[1] as { to?: string }).to);
const btn = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
const field = () => screen.getByRole('textbox', { name: 'Своими словами' });
const onSaved = vi.fn();
const onClose = vi.fn();

function open(needId: string | null = 'attachment') {
  render(
    <MemoryRouter>
      <ReplySheet modeId="detached_protector" needId={needId} onClose={onClose} onSaved={onSaved} />
    </MemoryRouter>,
  );
}

beforeEach(() => { vi.clearAllMocks(); create.mockResolvedValue({} as never); });
afterEach(cleanup);

describe('ReplySheet', () => {
  it('называет, чего не хватило; без потребности — только просьба выбрать', () => {
    open();
    expect(screen.getByText(/Тебе не хватило привязанности/)).toBeTruthy();
    expect(screen.getByText('Мой путь · 3 из 5')).toBeTruthy();
    cleanup();
    open(null);
    expect(screen.queryByText(/не хватило/)).toBeNull();
    expect(screen.getByText(/^Выбери фразу/)).toBeTruthy();
  });

  it('пока ничего не выбрано, сказать нечего; своё — без краевых пробелов', async () => {
    open();
    expect(btn('Сказать это себе').disabled).toBe(true);
    fireEvent.click(btn('Хотеть ответа нормально.'));
    expect(btn('Хотеть ответа нормально.').getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(field(), { target: { value: '  я рядом  ' } });
    expect(btn('Хотеть ответа нормально.').getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(btn('Сказать это себе'));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(create).toHaveBeenCalledWith({ text: 'я рядом', modeId: 'detached_protector' });
    expect(events()).toEqual(['reply_shown', 'reply_own']);
  });

  it('«Пропустить» ничего не сохраняет', async () => {
    open();
    fireEvent.click(btn('Пропустить'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(create).not.toHaveBeenCalled();
    expect(events()).toContain('reply_skip');
  });

  it('кризисный текст — карточка помощи', () => {
    open();
    fireEvent.change(field(), { target: { value: 'я хочу умереть' } });
    expect(screen.getByRole('link', { name: /8-800-100-49-94/ })).toBeTruthy();
  });

  it('сбой сохранения — экран остаётся, можно повторить', async () => {
    create.mockRejectedValueOnce(new Error('offline'));
    open();
    fireEvent.click(btn('Хотеть ответа нормально.'));
    fireEvent.click(btn('Сказать это себе'));
    expect(await screen.findByText('Не удалось сохранить.')).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
    expect(btn('Сказать это себе').disabled).toBe(false);
  });

  it('кризисный свой текст: лист не закрывается, помощь остаётся до «Вернуться на карту»', async () => {
    open();
    fireEvent.change(field(), { target: { value: 'Я не хочу жить' } });
    fireEvent.click(btn('Сказать это себе'));
    await waitFor(() => expect(btn('Вернуться на карту')).toBeTruthy());
    expect(screen.getByText('8-800-100-49-94')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
    fireEvent.click(btn('Вернуться на карту'));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('фраза поверх своего текста: видно, что сохранится; поле возвращает выбор, текст цел', async () => {
    open();
    fireEvent.change(field(), { target: { value: 'Мне можно устать' } });
    expect(field().className).toContain('is-on');
    fireEvent.click(btn('Хотеть ответа нормально.'));
    expect(field().className).not.toContain('is-on');
    expect(screen.getByRole('status').textContent).toMatch(/Сохранится выбранная фраза/);
    fireEvent.click(field());
    expect(btn('Хотеть ответа нормально.').getAttribute('aria-pressed')).toBe('false');
    expect((field() as HTMLTextAreaElement).value).toBe('Мне можно устать');
    fireEvent.click(btn('Сказать это себе'));
    await waitFor(() => expect(create).toHaveBeenCalledWith({ text: 'Мне можно устать', modeId: 'detached_protector' }));
  });

  it('пока сохраняется, «Назад» и «Пропустить» заблокированы', () => {
    create.mockReturnValue(new Promise(() => {}) as never);
    open();
    fireEvent.click(btn('Хотеть ответа нормально.'));
    fireEvent.click(btn('Сказать это себе'));
    expect((screen.getByRole('button', { name: /Назад/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(btn('Пропустить').disabled).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describeCrisisField('webapp/src/components/path/ReplyScreen.tsx', {
  open: () => open(),
  enter: (text) => fireEvent.change(field(), { target: { value: text } }),
});
