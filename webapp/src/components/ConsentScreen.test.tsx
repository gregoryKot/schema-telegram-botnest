// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

vi.mock('./DeleteAccountDialog', () => ({ DeleteAccountDialog: () => <div>удаление-диалог</div> }));
vi.mock('../api', () => ({ api: { trackEvent: vi.fn() } }));
vi.mock('../utils/addressForm', () => ({ useTr: () => (ty: string) => ty }));
import { api } from '../api';
import { ConsentScreen } from './ConsentScreen';
import { plainText } from '../test-support/plainText';

const track = (api as unknown as { trackEvent: ReturnType<typeof vi.fn> }).trackEvent;

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

// Первый шаг — приветствие (как DisclaimerWelcomeStep мини-аппа); согласия идут за ним.
function toPrivacy() {
  fireEvent.click(screen.getByText('Далее'));
}

describe('ConsentScreen', () => {
  it('открывается приветствием с меткой беты, согласий ещё нет', () => {
    render(<ConsentScreen onAccept={vi.fn()} failed={false} />);
    expect(screen.getByText('Всё по схеме')).toBeTruthy();
    expect(screen.getByText('БЕТА-ВЕРСИЯ')).toBeTruthy();
    expect(screen.getByText(/Хорошо, что ты здесь/)).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    toPrivacy();
    expect(screen.getByText('Шаг 2 из 3')).toBeTruthy();
    // С согласий можно вернуться к приветствию.
    fireEvent.click(screen.getByText('Назад'));
    expect(screen.getByText('Шаг 1 из 3')).toBeTruthy();
  });

  it('принять можно только после обеих галочек, один вызов onAccept', () => {
    const onAccept = vi.fn();
    render(<ConsentScreen onAccept={onAccept} failed={false} />);
    toPrivacy();
    const next = screen.getByText('Далее') as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(next);
    const start = screen.getByText('Начать') as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    fireEvent.click(start);
    expect(onAccept).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(start);
    expect(onAccept).toHaveBeenCalledTimes(1);
  });

  it('аналитика: welcome, privacy, not_therapy, done, каждый шаг один раз', () => {
    render(<ConsentScreen onAccept={vi.fn()} failed={false} />);
    toPrivacy();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('Далее'));
    fireEvent.click(screen.getByText('Назад'));
    fireEvent.click(screen.getByText('Далее'));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('Начать'));
    expect(track.mock.calls.map((c) => c[1].step)).toEqual(['welcome', 'privacy', 'not_therapy', 'done']);
  });

  it('закрыть без согласия нельзя: клик по фону ничего не делает', () => {
    const onAccept = vi.fn();
    render(<ConsentScreen onAccept={onAccept} failed={false} />);
    toPrivacy();
    fireEvent.click(screen.getByRole('presentation'));
    expect(screen.getByText('Данные и конфиденциальность')).toBeTruthy();
    expect(onAccept).not.toHaveBeenCalled();
  });

  it('failed показывает ошибку', () => {
    render(<ConsentScreen onAccept={vi.fn()} failed />);
    toPrivacy();
    expect(plainText(screen.getByRole('alert'))).toMatch(/Не получилось сохранить/);
  });

  it('повторное согласие объясняет, что изменилось; первое — нет', () => {
    const { unmount } = render(<ConsentScreen onAccept={vi.fn()} failed={false} startAt="privacy" />);
    expect(screen.getByText(/Текст согласия обновился/)).toBeTruthy();
    expect(screen.getByText('8-800-100-49-94')).toBeTruthy();
    fireEvent.click(screen.getByText('Удалить аккаунт'));
    expect(screen.getByText('удаление-диалог')).toBeTruthy();
    unmount();
    render(<ConsentScreen onAccept={vi.fn()} failed={false} />);
    toPrivacy();
    expect(screen.queryByText(/Текст согласия обновился/)).toBeNull();
  });

  it('startAt="privacy" (согласие на старую редакцию): приветствия нет, «Назад» нет, ссылка на текст согласия', () => {
    render(<ConsentScreen onAccept={vi.fn()} failed={false} startAt="privacy" />);
    expect(screen.getByText('Данные и конфиденциальность')).toBeTruthy();
    expect(screen.queryByText('БЕТА-ВЕРСИЯ')).toBeNull();
    expect(screen.queryByText('Назад')).toBeNull();
    expect(screen.getByRole('link', { name: 'Даю согласие' }).getAttribute('href')).toBe('/consent');
    expect(track.mock.calls.map((c) => c[1].step)).toEqual(['privacy']);
  });
});
