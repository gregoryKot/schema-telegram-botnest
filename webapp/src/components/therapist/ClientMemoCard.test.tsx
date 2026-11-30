// @vitest-environment jsdom
// «О клиенте»: заметка терапевта — сохранение, очистка, кризисная карточка, ошибка без потери текста.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() } }));
import { api, type TherapyClientSummary } from '../../api';
import { ClientMemoCard } from './ClientMemoCard';
import { describeCrisisField } from '../../test-support/crisisCardHarness';

afterEach(cleanup);

const clientWith = (memo: string | null) => ({ telegramId: 5, memo }) as unknown as TherapyClientSummary;
const setup = (memo: string | null, ok = true) => {
  const saveSessionInfo = vi.fn().mockResolvedValue(ok);
  render(<ClientMemoCard client={clientWith(memo)} detail={{ saveSessionInfo }} />);
  if (!memo) fireEvent.click(screen.getByRole('button', { name: '+ Добавить о клиенте' }));
  return { saveSessionInfo, field: screen.getByRole('textbox') as HTMLTextAreaElement };
};
const save = () => screen.getByRole('button', { name: 'Сохранить' });
const edit = (field: HTMLTextAreaElement, value: string) => { fireEvent.change(field, { target: { value } }); fireEvent.click(save()); };

describe('ClientMemoCard', () => {
  it('пустая заметка свёрнута в строку «Добавить о клиенте»; тап раскрывает поле', () => {
    render(<ClientMemoCard client={clientWith(null)} detail={{ saveSessionInfo: vi.fn() }} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ Добавить о клиенте' }));
    expect(screen.getByRole('textbox')).toBe(document.activeElement);
  });

  it('показывает сохранённый текст; тихая «Сохранить» появляется только при правке', () => {
    const { field } = setup('любит рисовать');
    expect(field.value).toBe('любит рисовать');
    expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull();
    fireEvent.change(field, { target: { value: 'любит рисовать и бегать' } });
    expect(save().className).toBe('ds-btn ds-btn--secondary');
    fireEvent.change(field, { target: { value: 'любит рисовать' } });
    expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull();
  });

  it('сохранение зовёт API с обрезанным текстом, шлёт событие без текста и пишет «Сохранено»', async () => {
    const { saveSessionInfo, field } = setup(null);
    edit(field, '  боится опоздать ');
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Сохранено'));
    expect(saveSessionInfo).toHaveBeenCalledWith({ memo: 'боится опоздать' });
    expect(api.trackEvent).toHaveBeenCalledWith('cabinet_client_memo_saved', { length: 15, cleared: false });
  });

  it('пустой текст уходит как null', async () => {
    const { saveSessionInfo, field } = setup('старое');
    edit(field, '   ');
    await waitFor(() => expect(saveSessionInfo).toHaveBeenCalledWith({ memo: null }));
    expect(api.trackEvent).toHaveBeenCalledWith('cabinet_client_memo_saved', { length: 0, cleared: true });
  });

  it('ошибка сохранения: текст остаётся, видна строка ошибки', async () => {
    const { field } = setup(null, false);
    edit(field, 'важное');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Не удалось сохранить'));
    expect(field.value).toBe('важное');
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describeCrisisField('webapp/src/components/therapist/ClientMemoCard.tsx', {
  open: () => void setup(null),
  enter: (text) => fireEvent.change(screen.getByRole('textbox'), { target: { value: text } }),
});
