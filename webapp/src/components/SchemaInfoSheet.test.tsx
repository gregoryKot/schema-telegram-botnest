// @vitest-environment jsdom
// SchemaInfoSheet — объясняющий лист «Как это работает» (потребности/схемы/
// режимы) + вход в тест YSQ (0% покрытия, 439 строк). YSQTestSheet
// мокаем заглушкой — он лениво импортируется и покрыт отдельно, здесь
// проверяем оркестрацию: переключение вкладок, разворачивание доменов схем,
// чек-ин режима, и три состояния CTA теста (нет/есть прогресс/есть результат)
// — денормализованное состояние в localStorage, должно совпадать с текстом кнопки.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SchemaInfoSheet } from './SchemaInfoSheet';
import { YSQ_RESULT_KEY, YSQ_PROGRESS_KEY } from '../utils/storageKeys';
import { api } from '../api';

vi.mock('./YSQTestSheet', () => ({
  YSQTestSheet: ({ onClose }: { onClose: (toSchema?: boolean) => void }) => (
    <div>
      Мок теста YSQ
      <button onClick={() => onClose()}>Закрыть тест</button>
      <button onClick={() => onClose(true)}>К карточке схемы</button>
    </div>
  ),
}));
const track = vi.hoisted(() => vi.fn());
vi.mock('./therapy/trackTherapyNudge', () => ({ trackTherapyNudge: track }));

beforeEach(() => {
  localStorage.clear();
  track.mockClear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderSheet(props: Partial<Parameters<typeof SchemaInfoSheet>[0]> = {}) {
  return render(
    <MemoryRouter>
      <SchemaInfoSheet onClose={vi.fn()} {...props} />
    </MemoryRouter>,
  );
}

describe('SchemaInfoSheet — строка моста к терапевту', () => {
  it('под вкладками «самопомощь, не замена терапии», показ уходит с местом schema_info', () => {
    renderSheet();
    expect(screen.getByText(/^Приложение — самопомощь, не замена терапии\./)).toBeTruthy();
    expect(track).toHaveBeenCalledWith('schema_info', 'shown');
  });
});

describe('SchemaInfoSheet — вкладки', () => {
  it('по умолчанию открыта вкладка «Потребности» с пятью потребностями', () => {
    renderSheet();
    expect(screen.getByText('Привязанность')).toBeTruthy();
    expect(screen.getByText('Самоконтроль')).toBeTruthy();
  });

  it('переключение на «Схемы» показывает список доменов', () => {
    renderSheet();
    fireEvent.click(screen.getByText('Схемы'));
    // Доменов 5 — просто проверяем, что вкладка сменилась (потребности пропали).
    expect(screen.queryByText('Привязанность')).toBeNull();
  });

  it('клик по домену схем раскрывает список схем внутри него', () => {
    renderSheet();
    fireEvent.click(screen.getByText('Схемы'));
    const domainHeader = screen.getAllByRole('button').find(b => b.textContent?.includes('Нарушение связи'));
    expect(domainHeader).toBeTruthy();
    expect(screen.queryByText('Покинутость / Нестабильность')).toBeNull();
    fireEvent.click(domainHeader!);
    // После раскрытия видны схемы этого домена (плитки-описания MapFold, без тапа).
    expect(screen.getByText('Покинутость / Нестабильность')).toBeTruthy();
    expect(domainHeader!.getAttribute('aria-expanded')).toBe('true');
  });

  it('переключение на «Режимы» показывает группы режимов', () => {
    renderSheet();
    fireEvent.click(screen.getByText('Режимы'));
    expect(screen.getByText('Уязвимый Ребёнок')).toBeTruthy();
    expect(screen.getByText('Здоровый Взрослый')).toBeTruthy();
  });
});

describe('SchemaInfoSheet — чек-ин режима', () => {
  it('клик по карточке «Как ты себя чувствуешь?» открывает выбор ощущения', () => {
    renderSheet();
    fireEvent.click(screen.getByText('Режимы'));
    fireEvent.click(screen.getByText('Как ты себя чувствуешь? →'));
    expect(screen.getByText('сейчас?')).toBeTruthy();
  });

  it('выбор ощущения показывает соответствующий режим и подсказку', () => {
    renderSheet();
    fireEvent.click(screen.getByText('Режимы'));
    fireEvent.click(screen.getByText('Как ты себя чувствуешь? →'));
    fireEvent.click(screen.getByText('Одиноко / страшно'));
    expect(screen.getByRole('heading', { name: 'Уязвимый Ребёнок' })).toBeTruthy();
    expect(screen.getByText('Что помогает')).toBeTruthy();
  });

  it('«Понятно» закрывает результат и возвращает к списку режимов', () => {
    renderSheet();
    fireEvent.click(screen.getByText('Режимы'));
    fireEvent.click(screen.getByText('Как ты себя чувствуешь? →'));
    fireEvent.click(screen.getByText('Одиноко / страшно'));
    fireEvent.click(screen.getByText('Понятно'));
    expect(screen.queryByText('Что помогает')).toBeNull();
  });
});

describe('SchemaInfoSheet — CTA теста YSQ (состояние из localStorage)', () => {
  it('без прогресса и результата — «Пройти тест на схемы»', () => {
    renderSheet();
    expect(screen.getByText('Пройти тест на схемы')).toBeTruthy();
    expect(screen.queryByText('Незаконченный тест')).toBeNull();
  });

  it('есть сохранённый прогресс, нет результата — «Продолжить тест» + баннер незаконченного', () => {
    localStorage.setItem(YSQ_PROGRESS_KEY, JSON.stringify({ answers: [1], page: 0 }));
    renderSheet();
    expect(screen.getByText('Продолжить тест')).toBeTruthy();
    expect(screen.getByText('Незаконченный тест')).toBeTruthy();
  });

  it('есть результат — «Мои результаты теста», баннер незаконченного не показывается', () => {
    localStorage.setItem(YSQ_RESULT_KEY, JSON.stringify({ top: [] }));
    localStorage.setItem(YSQ_PROGRESS_KEY, JSON.stringify({ answers: [1], page: 0 }));
    renderSheet();
    expect(screen.getByText('Мои результаты теста')).toBeTruthy();
    expect(screen.queryByText('Незаконченный тест')).toBeNull();
  });

  // QA 2026-11, К1: запрос терапевта — задание ysq_test; у входа в тест
  // о нём сказано, а не только в блоке «От терапевта».
  it('открытое задание «пройти тест» от терапевта — подпись «Терапевт просит пройти»', async () => {
    vi.spyOn(api, 'getTasks').mockResolvedValue([
      { id: 1, assignedBy: 9, type: 'ysq_test', text: 'Пройти тест на схемы', targetDays: null,
        needId: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T00:00:00Z' },
    ]);
    renderSheet();
    expect(await screen.findByText(/^Терапевт просит пройти/)).toBeTruthy();
    vi.restoreAllMocks();
  });

  it('клик по CTA открывает (замоканный) YSQTestSheet, закрытие возвращает к листу', async () => {
    // React.lazy резолвится асинхронно даже с замоканным модулем — ждём.
    renderSheet();
    fireEvent.click(screen.getByText('Пройти тест на схемы'));
    expect(await screen.findByText('Мок теста YSQ')).toBeTruthy();
    fireEvent.click(screen.getByText('Закрыть тест'));
    expect(screen.queryByText('Мок теста YSQ')).toBeNull();
    expect(screen.getByText('Пройти тест на схемы')).toBeTruthy();
  });
});

// Тест «сразу» (из «Паттернов», «Ещё», уведомления) после себя не оставляет человека в справочнике.
describe('SchemaInfoSheet — выход из теста, открытого сразу', () => {
  it('закрыл тест — закрылся и справочник', async () => {
    const onClose = vi.fn();
    renderSheet({ onClose, autoStartTest: true });
    fireEvent.click(await screen.findByText('Закрыть тест'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('закрыл ради карточки схемы — справочник остаётся', async () => {
    const onClose = vi.fn();
    renderSheet({ onClose, autoStartTest: true });
    fireEvent.click(await screen.findByText('К карточке схемы'));
    expect(screen.queryByText('Мок теста YSQ')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('SchemaInfoSheet — навигация назад', () => {
  it('кнопка «Назад» вызывает onClose (через useHistorySheet)', () => {
    const onClose = vi.fn();
    renderSheet({ onClose });
    fireEvent.click(screen.getByText('Назад'));
    expect(onClose).toHaveBeenCalled();
  });
});
