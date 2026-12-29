// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ files: true, openLink: vi.fn(), makePdf: vi.fn(), trackEvent: vi.fn(), report: vi.fn() }));
vi.mock('../../../shared/src/host', () => ({ getHost: () => ({ id: h.files ? 'web' : 'telegram', platform: 'web', openLink: h.openLink }) }));
vi.mock('./pdf/makePdf', () => ({ makePdf: h.makePdf }));
vi.mock('../api', () => ({ api: { trackEvent: h.trackEvent }, reportClientError: h.report }));

import { SheetButton } from './SheetButton';
import { MODE_DIARY_SHEETS } from './taskSheets';

const press = () => fireEvent.click(screen.getByRole('button', { name: 'Скачать PDF' }));

beforeEach(() => {
  vi.clearAllMocks();
  h.files = true;
  h.makePdf.mockResolvedValue(new File(['x'], 'a.pdf'));
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  HTMLAnchorElement.prototype.click = vi.fn();
});

describe('SheetButton', () => {
  it('браузер: файл скачан, событие без текста ответа', async () => {
    render(<SheetButton place="exercise" sheets={[{ label: 'С ответами', request: { id: 'letter', answers: { text: 'личное' } } }]} />);
    press();
    await waitFor(() => expect(h.trackEvent).toHaveBeenCalledWith('sheet_download', { sheet: 'letter', filled: true, place: 'exercise' }));
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });

  it('мессенджер: пустой бланк открывается ссылкой сразу по нажатию', () => {
    h.files = false;
    render(<SheetButton place="exercise" sheets={[{ label: 'Бланк', request: { id: 'safe' } }]} />);
    press();
    expect(h.openLink).toHaveBeenCalledWith(`${window.location.origin}/sheet/safe`);
    expect(h.makePdf).not.toHaveBeenCalled();
  });

  it('мессенджер без «Поделиться файлом»: лист с ответами — подсказка, куда идти', async () => {
    h.files = false;
    render(<SheetButton place="exercise" sheets={[{ label: 'С ответами', request: { id: 'letter', answers: { text: 'личное' } } }]} />);
    press();
    expect((await screen.findByRole('status')).textContent).toContain('schemehappens.ru');
    expect(h.openLink).not.toHaveBeenCalled();
    expect(h.trackEvent).not.toHaveBeenCalled();
  });

  it('сбой сборки виден, кнопка снова живая', async () => {
    h.makePdf.mockRejectedValue(new Error('net'));
    render(<SheetButton place="exercise" sheets={[{ label: 'Бланк', request: { id: 'safe' } }]} />);
    press();
    expect((await screen.findByRole('status')).textContent).toContain('Лист не собрался');
    expect(h.report).toHaveBeenCalledTimes(1);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Скачать PDF' }).disabled).toBe(false);
  });

  it('несколько листов — меню, скачивается выбранный', async () => {
    render(<SheetButton place="diary" sheets={MODE_DIARY_SHEETS} />);
    press();
    fireEvent.click(await screen.findByRole('menuitem', { name: 'На неделю' }));
    await waitFor(() => expect(h.makePdf).toHaveBeenCalledWith({ id: 'mode_week' }, 'ty'));
  });

  it('листов нет — кнопки нет', () => {
    const { container } = render(<SheetButton place="task" sheets={[]} />);
    expect(container.innerHTML).toBe('');
  });
});
