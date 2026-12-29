// @vitest-environment jsdom
// Точка монтирования карты себя: скелетон по форме, пока данные не готовы
// (правило CLAUDE.md — силуэт, не спиннер), и завязка на useHistorySheet
// (fixed-оверлей обязан использовать хук, иначе «Назад» браузера уводит из
// приложения).
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SelfMapOverlay } from './SelfMapOverlay';

vi.mock('../../api', () => ({
  api: {
    getModeDiary: vi.fn().mockReturnValue(new Promise(() => {})),
    getModeNotes: vi.fn().mockResolvedValue([]),
    getProfile: vi.fn().mockResolvedValue({ ysq: { completedAt: null } }),
    getPhraseChecks: vi.fn().mockResolvedValue([]),
    getSelfAnswers: vi.fn().mockResolvedValue([]),
    getJourney: vi.fn().mockResolvedValue({ counts: { selfAnswers: 0 }, items: [] }),
    createSelfAnswer: vi.fn().mockResolvedValue({}),
    deleteSelfAnswer: vi.fn().mockResolvedValue({}),
    trackEvent: vi.fn().mockResolvedValue(undefined),
  },
  reportClientError: vi.fn(),
}));
vi.mock('../path/usePathStep', () => ({ usePathStep: () => ({ step: null }) }));
vi.mock('../path/NeedPersonLink', () => ({ NeedPersonLink: () => null }));
const openPattern = vi.fn();
vi.mock('../../sections/schemas/usePatternLayer', () => ({
  usePatternLayer: () => ({ openPattern, layer: null }),
}));
import { api } from '../../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function renderOverlay(over = {}) {
  const props = {
    onClose: vi.fn(),
    onStartCase: vi.fn(),
    onOpenTracker: vi.fn(),
    onOpenSchema: vi.fn(),
    ...over,
  };
  render(
    <MemoryRouter>
      <SelfMapOverlay {...props} />
    </MemoryRouter>,
  );
  return props;
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('SelfMapOverlay', () => {
  it('падает без MemoryRouter — завязан на useHistorySheet', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <SelfMapOverlay
          onClose={vi.fn()}
          onStartCase={vi.fn()}
          onOpenTracker={vi.fn()}
          onOpenSchema={vi.fn()}
        />,
      ),
    ).toThrow();
    spy.mockRestore();
  });

  it('пока данные не готовы — скелетон, а не пустая карта и не спиннер-текст', () => {
    renderOverlay();
    expect(screen.getByRole('heading', { name: 'Моя карта' })).toBeTruthy();
    expect(screen.queryByText('Кто поддерживает')).toBeNull();
  });

  it('сбой загрузки — не вечный силуэт: ошибка и «Повторить»', async () => {
    mockApi.getModeDiary.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]);
    renderOverlay();
    fireEvent.click(await screen.findByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(screen.getByText('Кто поддерживает')).toBeTruthy());
  });

  it('когда данные готовы — показывает саму карту', async () => {
    mockApi.getModeDiary.mockResolvedValue([]);
    renderOverlay();
    await waitFor(() => expect(screen.getByText('Кто поддерживает')).toBeTruthy());
  });
});

/** Дни считаем от «сейчас», а не от литеральной даты — тест не протухает. */
const isoDaysAgo = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
};
const entry = (modeId: string, n = 1) => ({ modeId, createdAt: isoDaysAgo(n), healthyResponse: null });
const tap = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }));

describe('SelfMapOverlay — действия карты', () => {
  it.each([
    ['Разобрать момент', [], 'new_case'],
    ['Разобрать новый момент', [entry('detached_protector')], 'new_case'],
  ])('«%s» закрывает карту, открывает разбор и пишет событие', async (name, rows, to) => {
    mockApi.getModeDiary.mockResolvedValue(rows);
    const onStartCase = vi.fn();
    renderOverlay({ onStartCase });
    await tap(name);
    expect(onStartCase).toHaveBeenCalledTimes(1);
    expect(mockApi.trackEvent).toHaveBeenCalledWith('self_map_link', { to });
  });

  it('Карающий Критик: кнопка открывает экран поддержки поверх карты', async () => {
    mockApi.getModeDiary.mockResolvedValue([entry('punitive_critic')]);
    const props = renderOverlay();
    await screen.findByRole('button', { name: 'Поддержать себя' });
    expect(screen.queryByRole('button', { name: /Ответить/ })).toBeNull();
    await tap('Поддержать себя');
    expect(screen.getByRole('heading', { name: 'Вышел Карающий Критик' })).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('self_map_link', { to: 'critic' });
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it('«Ответить этой части» → фраза сказана себе → карта показывает её (сохранил → нашёл)', async () => {
    const saved: Array<{ id: number; modeId: string; text: string; createdAt: string }> = [];
    mockApi.getModeDiary.mockResolvedValue([{ ...entry('detached_protector'), actualNeed: 'привязанность' }]);
    mockApi.getSelfAnswers.mockImplementation(async () => [...saved]);
    mockApi.getJourney.mockImplementation(async () => ({ counts: { selfAnswers: saved.length }, items: [] }));
    mockApi.createSelfAnswer.mockImplementation(async (body: { modeId: string; text: string }) => {
      saved.push({ ...body, id: 9, createdAt: isoDaysAgo(0) });
    });
    mockApi.deleteSelfAnswer.mockImplementation(async () => { saved.length = 0; });
    const onStartCase = vi.fn();
    renderOverlay({ onStartCase });
    await tap('Ответить этой части');
    await tap('Хотеть ответа нормально.');
    await tap('Сказать это себе');
    expect(await screen.findByText('«Хотеть ответа нормально.»')).toBeTruthy();
    expect(screen.getByText('1 твой ответ')).toBeTruthy();
    expect(mockApi.createSelfAnswer).toHaveBeenCalledWith({ text: 'Хотеть ответа нормально.', modeId: 'detached_protector' });
    expect(mockApi.trackEvent).toHaveBeenCalledWith('self_map_link', { to: 'reply' });
    expect(onStartCase).not.toHaveBeenCalled();

    await tap('Убрать эту фразу');
    await tap('Убрать');
    await waitFor(() => expect(screen.queryByText('«Хотеть ответа нормально.»')).toBeNull());
    expect(mockApi.deleteSelfAnswer).toHaveBeenCalledWith(9);
  });

  it.each(['punitive_critic', 'lonely_child'])('%s: фраза сказана себе → после закрытия карта показывает её (сохранил → нашёл)', async (modeId) => {
    const saved: Array<{ id: number; modeId: string; text: string; createdAt: string }> = [];
    mockApi.getModeDiary.mockResolvedValue([entry(modeId)]);
    mockApi.getSelfAnswers.mockImplementation(async () => [...saved]);
    mockApi.createSelfAnswer.mockImplementation(async (body: { modeId: string; text: string }) => {
      saved.push({ ...body, id: 3, createdAt: isoDaysAgo(0) });
    });
    renderOverlay();
    await tap('Поддержать себя');
    await tap('Сказать это себе');
    await screen.findByText('Фраза сохранена на «Моей карте».');
    expect(screen.queryByText('1 твой ответ')).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'Закрыть' }).at(-1)!);
    await waitFor(() => expect(screen.getByText('1 твой ответ')).toBeTruthy());
    saved.length = 0; // мок переживает clearAllMocks — соседним тестам ответы не нужны
  });

  it('свои слова считаются из дневника, карточки режима и «Разбора фразы»', async () => {
    const at = isoDaysAgo(1);
    mockApi.getModeDiary.mockResolvedValue([{ ...entry('detached_protector'), id: 1, healthyResponse: 'Из дневника' }]);
    mockApi.getModeNotes.mockResolvedValue([{ modeId: 'detached_protector', healthyView: 'Из карточки', updatedAt: at }]);
    mockApi.getPhraseChecks.mockResolvedValueOnce([{ id: 2, rewrite: 'Из разбора фразы', inWarmWords: true, createdAt: at }]);
    renderOverlay();
    await waitFor(() => expect(screen.getByText('3 твоих ответа')).toBeTruthy());
  });

});

describe('SelfMapOverlay — режим и схема открывают паттерн поверх карты', () => {
  it('тап по режиму открывает слой паттерна, а карту не закрывает', async () => {
    mockApi.getModeDiary.mockResolvedValue([entry('detached_protector')]);
    mockApi.getModeNotes.mockResolvedValue([{ modeId: 'detached_protector', alias: 'Стена', triggers: '' }]);
    const props = renderOverlay();
    await tap('Подробнее о карте');
    fireEvent.click(document.querySelector('.sm-list .ds-list-title')!);
    expect(openPattern).toHaveBeenCalledWith('mode', 'detached_protector');
    expect(mockApi.trackEvent).toHaveBeenCalledWith('self_map_link', { to: 'mode' });
    expect(props.onClose).not.toHaveBeenCalled();
  });
});
