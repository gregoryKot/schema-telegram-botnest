// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

let ty = true;
vi.mock('../../utils/addressForm', () => ({ useTr: () => (a: string, b: string) => (ty ? a : b) }));
const toggle = vi.fn();
let pushState: string | null = 'off';
let notice: string | null = null;
vi.mock('../../push/usePushDevice', () => ({ usePushDevice: () => ({ state: pushState, busy: false, notice, toggle }) }));
import { ReminderHint } from './ReminderHint';
import { hasReminderHintSeen } from './reminderHintSeen';
import { renderHook } from '@testing-library/react';
import { markSheetOpen, useAnySheetOpen } from '../../hooks/openSheets';
import { act } from '@testing-library/react';

const settings = { notifyLocalHour: 21, notifyChannel: null } as never;

beforeEach(() => { localStorage.clear(); ty = true; pushState = 'off'; notice = null; toggle.mockClear(); });
afterEach(cleanup);

describe('ReminderHint', () => {
  it('канал есть — обещает с реальным часом, кнопка одна', () => {
    render(<ReminderHint settings={{ notifyLocalHour: 9, notifyChannel: 'telegram' } as never} onClose={vi.fn()} />);
    expect(screen.getByText(/В 09:00 напомню о дне в Telegram/)).toBeTruthy();
    expect(screen.queryByText('Включить уведомления')).toBeNull();
  });

  it('пока видна, слой отмечен открытым — баннер куки не встаёт на то же место', () => {
    const { result, rerender } = renderHook(() => useAnySheetOpen());
    const view = render(<ReminderHint settings={settings} onClose={vi.fn()} />);
    rerender();
    expect(result.current).toBe(true);
    view.unmount();
    rerender();
    expect(result.current).toBe(false);
  });

  it('поверх открытого листа не ложится на его кнопки и возвращается, когда лист закрыт', () => {
    render(<ReminderHint settings={settings} onClose={vi.fn()} />);
    let close = () => {};
    act(() => { close = markSheetOpen('some-sheet'); });
    expect(screen.queryByText('Вечернее напоминание')).toBeNull();
    act(() => close());
    expect(screen.getByText('Вечернее напоминание')).toBeTruthy();
  });

  it('«Хорошо» ставит флаг и закрывает', () => {
    const onClose = vi.fn();
    render(<ReminderHint settings={{ notifyLocalHour: 21, notifyChannel: 'push' } as never} onClose={onClose} />);
    fireEvent.click(screen.getByText('Хорошо'));
    expect(hasReminderHintSeen()).toBe(true);
    expect(onClose).toHaveBeenCalled();
  });

  it('канала нет, браузер умеет: не обещает, кнопка зовёт toggle, обращение по форме', () => {
    render(<ReminderHint settings={settings} onClose={vi.fn()} />);
    expect(screen.getByText(/пока некуда прислать\. Включи уведомления/)).toBeTruthy();
    fireEvent.click(screen.getByText('Включить уведомления'));
    expect(toggle).toHaveBeenCalled();
    cleanup();
    ty = false;
    render(<ReminderHint settings={settings} onClose={vi.fn()} />);
    expect(screen.getByText(/Включите уведомления/)).toBeTruthy();
  });

  it('канала нет, состояние уведомлений ещё едет — ничего не рисует', () => {
    pushState = null;
    const { container } = render(<ReminderHint settings={settings} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('включили, пробное дошло — закрывается сама; не дошло — остаётся и говорит об этом', () => {
    const onClose = vi.fn();
    const view = render(<ReminderHint settings={settings} onClose={onClose} />);
    fireEvent.click(screen.getByText('Включить уведомления'));
    pushState = 'on'; notice = 'not-delivered';
    view.rerender(<ReminderHint settings={settings} onClose={onClose} />);
    expect(screen.getByText(/Пробное уведомление не дошло/)).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    notice = null;
    view.rerender(<ReminderHint settings={settings} onClose={onClose} />);
    expect(onClose).toHaveBeenCalled();
    expect(hasReminderHintSeen()).toBe(true);
  });

  it('не удалось включить — причина видна под текстом', () => {
    notice = 'enable-failed';
    render(<ReminderHint settings={settings} onClose={vi.fn()} />);
    expect(screen.getByText(/Не получилось включить/)).toBeTruthy();
  });
});
