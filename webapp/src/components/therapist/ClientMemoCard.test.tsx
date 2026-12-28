// @vitest-environment jsdom
// «О клиенте»: заметка терапевта — сохранение, очистка, кризисная карточка, ошибка без потери текста.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() } }));
import { api, type TherapyClientSummary } from '../../api';
import { ClientMemoCard } from './ClientMemoCard';
import { memoStartsOpen } from './clientMemoOpen';
import { describeCrisisField } from '../../test-support/crisisCardHarness';

afterEach(() => { cleanup(); localStorage.clear(); });

const clientWith = (memo: string | null) => ({ telegramId: 5, urlCode: 'aaaaaaaf', memo }) as unknown as TherapyClientSummary;
const line = () => screen.getByRole('button', { name: /О клиенте/ });
const edit = () => screen.queryByRole('button', { name: 'Изменить' });
// Сохранённая заметка без черновика — строкой: тап раскрывает текст, «Изменить» даёт поле.
const setup = (memo: string | null, ok = true) => {
  const saveSessionInfo = vi.fn().mockResolvedValue(ok);
  render(<ClientMemoCard client={clientWith(memo)} detail={{ saveSessionInfo }} open />);
  if (line().getAttribute('aria-expanded') === 'false') fireEvent.click(line());
  const button = edit(); if (button) fireEvent.click(button);
  return { saveSessionInfo, field: screen.getByRole('textbox') as HTMLTextAreaElement };
};

describe('ClientMemoCard', () => {
  it('свёрнутая заметка не рисуется вовсе; раскрыли снаружи — поле с фокусом', () => {
    const detail = { saveSessionInfo: vi.fn() };
    const { container, rerender } = render(<ClientMemoCard client={clientWith(null)} detail={detail} open={false} />);
    expect(container.innerHTML).toBe('');
    rerender(<ClientMemoCard client={clientWith(null)} detail={detail} open />);
    expect(screen.getByRole('textbox')).toBe(document.activeElement);
    expect(line().getAttribute('aria-expanded')).toBe('true');
  });

  it('свернули недописанное — строка говорит «не сохранено», а не показывает старый текст', () => {
    setup('любит рисовать');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'любит рисовать и бегать' } });
    fireEvent.click(line());
    expect(line().textContent).toBe('О клиенте · не сохранено');
  });

  it('сохранённая — одной строкой; тап раскрывает текст, повторный сворачивает; «Изменить» даёт поле с фокусом', () => {
    const detail = { saveSessionInfo: vi.fn() };
    render(<ClientMemoCard client={clientWith('любит рисовать')} detail={detail} open />);
    expect(line().textContent).toBe('любит рисовать');
    expect(line().getAttribute('aria-label')).toBe('О клиенте: любит рисовать');
    expect(line().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(line());
    expect(screen.getByText('любит рисовать').tagName).toBe('P');
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(line());
    expect(screen.queryByText('любит рисовать', { selector: 'p' })).toBeNull();
    fireEvent.click(line());
    fireEvent.click(edit()!);
    expect(screen.getByRole('textbox')).toBe(document.activeElement);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'любит рисовать и бегать' } });
    cleanup(); // черновик остался в хранилище — раскрыта сразу полем
    render(<ClientMemoCard client={clientWith('любит рисовать')} detail={detail} open />);
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('любит рисовать и бегать');
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('любит рисовать', { selector: 'p' })).toBeTruthy();
    cleanup(); // «Отмена» стёрла и черновик
    render(<ClientMemoCard client={clientWith('любит рисовать')} detail={detail} open />);
    expect(line().getAttribute('aria-expanded')).toBe('false');
    cleanup();
    render(<ClientMemoCard client={clientWith(null)} detail={detail} open />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'передумали' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' })); // у пустой «Отмена» сворачивает и стирает набранное
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'О клиенте' }));
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('');
  });

  it('memoStartsOpen: раскрыта с порога при сохранённом тексте или черновике, иначе свёрнута', () => {
    expect(memoStartsOpen(clientWith(null))).toBe(false);
    expect(memoStartsOpen(clientWith('любит рисовать'))).toBe(true);
    render(<ClientMemoCard client={clientWith(null)} detail={{ saveSessionInfo: vi.fn() }} open />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'черновик' } });
    cleanup(); // размонтирование сбрасывает черновик в хранилище
    expect(memoStartsOpen(clientWith(null))).toBe(true);
  });

  it('пара «Сохранить» и «Отмена»: «Сохранить» активна только при правке, прежний текст её гасит', () => {
    const { field } = setup('любит рисовать');
    expect(field.value).toBe('любит рисовать');
    expect(screen.getByRole('button', { name: 'Отмена' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Сохранить' })).toHaveProperty('disabled', true);
    fireEvent.change(field, { target: { value: 'любит рисовать и бегать' } });
    expect(screen.getByRole('button', { name: 'Сохранить' })).toHaveProperty('disabled', false);
    fireEvent.change(field, { target: { value: 'любит рисовать' } });
    expect(screen.getByRole('button', { name: 'Сохранить' })).toHaveProperty('disabled', true);
  });

  it('подпись «видишь только ты» у раскрытой заметки (форма «ты» по умолчанию; вилка — useTr)', () => {
    setup('текст');
    expect(screen.getByText('О клиенте · видишь только ты')).toBeTruthy();
  });

  it('сохранение зовёт API с обрезанным текстом, шлёт событие без текста и пишет «Сохранено»', async () => {
    const { saveSessionInfo, field } = setup(null);
    fireEvent.change(field, { target: { value: '  боится опоздать ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Сохранено'));
    expect(saveSessionInfo).toHaveBeenCalledWith({ memo: 'боится опоздать' });
    expect(api.trackEvent).toHaveBeenCalledWith('cabinet_client_memo_saved', { length: 15, cleared: false });
    expect(screen.queryByRole('textbox')).toBeNull(); // после сохранения — снова текст
    expect(screen.getByText('боится опоздать', { selector: 'p' })).toBeTruthy();
  });

  it('пустой текст уходит как null', async () => {
    const { saveSessionInfo, field } = setup('старое');
    fireEvent.change(field, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(saveSessionInfo).toHaveBeenCalledWith({ memo: null }));
    expect(api.trackEvent).toHaveBeenCalledWith('cabinet_client_memo_saved', { length: 0, cleared: true });
  });

  it('ошибка сохранения: текст остаётся, видна строка ошибки', async () => {
    const { field } = setup(null, false);
    fireEvent.change(field, { target: { value: 'важное' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Не удалось сохранить'));
    expect(field.value).toBe('важное');
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('ClientMemoCard: черновик', () => {
  it('несохранённый текст переживает уход с вкладки (размонтирование) и стирается после сохранения', async () => {
    localStorage.clear();
    const first = setup('старое');
    fireEvent.change(first.field, { target: { value: 'старое и новое' } });
    cleanup();
    expect(localStorage.getItem('therapist_memo_draft_aaaaaaaf')).toContain('старое и новое'); // ключ — код карточки

    const second = setup('старое');
    expect(second.field.value).toBe('старое и новое');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Сохранено'));
    expect(localStorage.getItem('therapist_memo_draft_aaaaaaaf')).toBeNull();
  });
});

describeCrisisField('webapp/src/components/therapist/ClientMemoCard.tsx', {
  open: () => void setup(null),
  enter: (text) => fireEvent.change(screen.getByRole('textbox'), { target: { value: text } }),
});
