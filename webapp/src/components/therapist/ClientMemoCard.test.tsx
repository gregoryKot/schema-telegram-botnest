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
const fold = () => screen.getByRole('button', { name: /О клиенте/ });
// Сохранённая заметка без черновика свёрнута: поле появляется после клика по шапке свёртки.
const setup = (memo: string | null, ok = true) => {
  const saveSessionInfo = vi.fn().mockResolvedValue(ok);
  render(<ClientMemoCard client={clientWith(memo)} detail={{ saveSessionInfo }} open />);
  if (fold().getAttribute('aria-expanded') === 'false') fireEvent.click(fold());
  return { saveSessionInfo, field: screen.getByRole('textbox') as HTMLTextAreaElement };
};

describe('ClientMemoCard', () => {
  it('свёрнутая заметка не рисуется вовсе; раскрыли снаружи — поле с фокусом', () => {
    const detail = { saveSessionInfo: vi.fn() };
    const { container, rerender } = render(<ClientMemoCard client={clientWith(null)} detail={detail} open={false} />);
    expect(container.innerHTML).toBe('');
    rerender(<ClientMemoCard client={clientWith(null)} detail={detail} open />);
    expect(screen.getByRole('textbox')).toBe(document.activeElement);
    expect(fold().getAttribute('aria-expanded')).toBe('true');
  });

  it('свёртка: сохранённая без черновика — закрыта, пустая и с черновиком — открыта', () => {
    const detail = { saveSessionInfo: vi.fn() };
    render(<ClientMemoCard client={clientWith('любит рисовать')} detail={detail} open />);
    expect(fold().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(fold().querySelector('.tcp-fold-sub')!.textContent).toBe('есть заметка'); // тихая подпись в шапке свёртки
    fireEvent.click(fold());
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'любит рисовать и бегать' } });
    cleanup(); // черновик остался в хранилище
    render(<ClientMemoCard client={clientWith('любит рисовать')} detail={detail} open />);
    expect(fold().getAttribute('aria-expanded')).toBe('true');
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('любит рисовать и бегать');
    cleanup(); localStorage.clear();
    render(<ClientMemoCard client={clientWith(null)} detail={detail} open />);
    expect(fold().getAttribute('aria-expanded')).toBe('true');
    expect(fold().querySelector('.tcp-fold-sub')).toBeNull();
  });

  it('memoStartsOpen: раскрыта с порога при сохранённом тексте или черновике, иначе свёрнута', () => {
    expect(memoStartsOpen(clientWith(null))).toBe(false);
    expect(memoStartsOpen(clientWith('любит рисовать'))).toBe(true);
    render(<ClientMemoCard client={clientWith(null)} detail={{ saveSessionInfo: vi.fn() }} open />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'черновик' } });
    cleanup(); // размонтирование сбрасывает черновик в хранилище
    expect(memoStartsOpen(clientWith(null))).toBe(true);
  });

  it('показывает сохранённый текст; «Сохранить» появляется только при правке и пропадает, если вернули прежний', () => {
    const { field } = setup('любит рисовать');
    expect(field.value).toBe('любит рисовать');
    expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull();
    fireEvent.change(field, { target: { value: 'любит рисовать и бегать' } });
    expect(screen.getByRole('button', { name: 'Сохранить' })).toHaveProperty('disabled', false);
    fireEvent.change(field, { target: { value: 'любит рисовать' } });
    expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull();
  });

  it('подпись «видишь только ты» у раскрытой заметки (форма «ты» по умолчанию; вилка — useTr)', () => {
    setup('текст');
    expect(screen.getByText('видишь только ты')).toBeTruthy();
  });

  it('сохранение зовёт API с обрезанным текстом, шлёт событие без текста и пишет «Сохранено»', async () => {
    const { saveSessionInfo, field } = setup(null);
    fireEvent.change(field, { target: { value: '  боится опоздать ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Сохранено'));
    expect(saveSessionInfo).toHaveBeenCalledWith({ memo: 'боится опоздать' });
    expect(api.trackEvent).toHaveBeenCalledWith('cabinet_client_memo_saved', { length: 15, cleared: false });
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

    const second = setup('старое');
    expect(second.field.value).toBe('старое и новое');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Сохранено'));
    expect(localStorage.getItem('therapist_memo_draft_5')).toBeNull();
  });

  // Т8 (Б): ключ — код карточки; черновик под старым ключом по id не теряется и не всплывает после сохранения.
  it('черновик под старым ключом по id: в поле, переезжает под код, после сохранения нет ни одного', async () => {
    localStorage.setItem('therapist_memo_draft_5', JSON.stringify({ startedAt: '', data: { text: 'до кода' } }));
    const client = { telegramId: 5, urlCode: 'ghjkmnpq', memo: null } as unknown as TherapyClientSummary;
    expect(memoStartsOpen(client)).toBe(true);
    render(<ClientMemoCard client={client} detail={{ saveSessionInfo: vi.fn().mockResolvedValue(true) }} open />);
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('до кода');
    expect(localStorage.getItem('therapist_memo_draft_5')).toBeNull();
    expect(localStorage.getItem('therapist_memo_draft_ghjkmnpq')).toContain('до кода');
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Сохранено'));
    expect(localStorage.getItem('therapist_memo_draft_ghjkmnpq')).toBeNull();
    expect(memoStartsOpen(client)).toBe(false); // ни под кодом, ни под id черновика не осталось
  });
});

describeCrisisField('webapp/src/components/therapist/ClientMemoCard.tsx', {
  open: () => void setup(null),
  enter: (text) => fireEvent.change(screen.getByRole('textbox'), { target: { value: text } }),
});
