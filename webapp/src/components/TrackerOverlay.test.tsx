// @vitest-environment jsdom
// Компонентные тесты TrackerOverlay (webapp, «один вопрос на экран»): вопрос,
// ответ словами, автопереход, «Пропустить», экран «Готово», бэкфилл, сохранение
// (debounce автосейва), ошибка API. Образец сетапа: мок '../api', vi.useFakeTimers.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter, RouterProvider, createBrowserRouter } from 'react-router-dom';
import { TrackerOverlay } from './TrackerOverlay';
import { HistorySheet } from './HistorySheet';
import { sheetStackOf } from '../hooks/historySheetStack';
import { AUTO_ADVANCE_MS } from './trackerOverlay/trackerFlow';
import { TRACKER_ONBOARDING_KEY, TRACKER_ORIGIN_NOTE } from '../../../shared/src/needs/trackerOnboarding';
import { glue } from '../../../shared/src/utils/typo';
import type { Need } from '../types';
import { todayStr } from '../../../shared/src/utils/format';

// useHistorySheet (внутри TrackerOverlay) требует react-router-контекст.
vi.mock('../api', () => ({
  // getSettings — лист потребности узнаёт, дойдёт ли напоминание (U5); getNote — заметка дня в истории.
  api: { history: vi.fn().mockResolvedValue([]), ratings: vi.fn(), saveRating: vi.fn(), trackEvent: vi.fn(), getSettings: vi.fn().mockResolvedValue({}), getNote: vi.fn().mockResolvedValue({ text: null, tags: [] }) },
  reportClientError: vi.fn(),
}));
import { api, reportClientError } from '../api';
import { plainText } from '../test-support/plainText';
// Строка склеена glue при отрисовке (U+2011 в «схема-терапии»); NBSP сводит к пробелу нормализатор testing-library.
const NOTE = glue(TRACKER_ORIGIN_NOTE).replace(/\s+/g, ' ');
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const mockReportClientError = reportClientError as ReturnType<typeof vi.fn>;

const NEEDS: Need[] = [
  { id: 'attachment', emoji: '🤝', title: 'Привязанность', chartLabel: 'Привяз.' },
  { id: 'autonomy', emoji: '🧭', title: 'Автономия', chartLabel: 'Автон.' },
];

type Over = Record<string, unknown>;

// Родитель держит оценки, как AppShell: ответ меняет ratings, автопереход смотрит на них.
function Harness({ initial = {}, ...rest }: { initial?: Record<string, number> } & Over) {
  const [ratings, setRatings] = useState(initial);
  return (
    <TrackerOverlay
      needs={NEEDS}
      ratings={ratings}
      onChange={(id: string, v: number) => setRatings((r) => ({ ...r, [id]: v }))}
      onSaved={vi.fn()}
      onClose={vi.fn()}
      {...rest}
    />
  );
}

function renderOverlay(props: Over = {}) {
  return render(
    <MemoryRouter>
      <Harness {...props} />
    </MemoryRouter>,
  );
}

const answer = (label: RegExp | string) => fireEvent.click(screen.getByRole('button', { name: label }));
const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const heading = (name: string) => screen.getByRole('heading', { level: 1, name });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  localStorage.clear();
  mockApi.saveRating.mockResolvedValue({ ok: true, allDone: false });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('TrackerOverlay — вопрос', () => {
  it('показывает номер, название, вопрос про сегодня и пять ответов словами', () => {
    renderOverlay();
    expect(screen.getByText('Потребность 1 из 2')).toBeTruthy();
    expect(heading('Привязанность')).toBeTruthy();
    expect(screen.getByText(/Хватало ли тебе сегодня тепла/)).toBeTruthy();
    expect(screen.getByText('Выбор сохраняется сразу и сам открывает следующий вопрос.')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Привязанность' }).querySelectorAll('button')).toHaveLength(5);
  });

  it('открывает нужную потребность по initialNeedId, а не первую в списке', () => {
    renderOverlay({ initialNeedId: 'autonomy' });
    expect(heading('Автономия')).toBeTruthy();
  });

  it('открывается на первой неоценённой', () => {
    renderOverlay({ initial: { attachment: 6 } });
    expect(heading('Автономия')).toBeTruthy();
  });

  it('тап по точке прогресса переключает потребность', () => {
    renderOverlay();
    fireEvent.click(screen.getByRole('button', { name: 'Автономия' }));
    expect(heading('Автономия')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Привязанность' }));
    expect(heading('Привязанность')).toBeTruthy();
  });

  it('ссылка «Подробнее о потребности» открывает лист потребности', () => {
    renderOverlay();
    fireEvent.click(screen.getByText('Подробнее о потребности'));
    // Лист открыт из трекера — и кнопка ведёт назад в трекер (QA 2026-11, B-М8).
    expect(screen.getByText('Назад к трекеру')).toBeTruthy();
    expect(screen.queryByText('Назад к дневнику')).toBeNull();
  });

  it('свайп влево переключает на следующую потребность, вправо — назад', () => {
    const { container } = renderOverlay();
    const root = container.querySelector('.tk2-overlay') as HTMLElement;
    fireEvent.touchStart(root, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(root, { changedTouches: [{ clientX: 100, clientY: 100 }] });
    expect(heading('Автономия')).toBeTruthy();
    fireEvent.touchStart(root, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchEnd(root, { changedTouches: [{ clientX: 300, clientY: 100 }] });
    expect(heading('Привязанность')).toBeTruthy();
  });

  it('вертикальный жест не листает', () => {
    const { container } = renderOverlay();
    const root = container.querySelector('.tk2-overlay') as HTMLElement;
    fireEvent.touchStart(root, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(root, { changedTouches: [{ clientX: 150, clientY: 400 }] });
    expect(heading('Привязанность')).toBeTruthy();
  });
});

describe('TrackerOverlay — ответ и автопереход', () => {
  it('ответ сразу пробрасывается наверх (onChange) значением слова', () => {
    const onChange = vi.fn();
    renderOverlay({ onChange });
    answer(/В основном да/);
    expect(onChange).toHaveBeenCalledWith('attachment', 8);
  });

  it('следующий вопрос открывается через ~250 мс, а не мгновенно', async () => {
    renderOverlay();
    answer(/В основном да/);
    expect(heading('Привязанность')).toBeTruthy();
    await advance(AUTO_ADVANCE_MS - 10);
    expect(heading('Привязанность')).toBeTruthy();
    await advance(20);
    expect(heading('Автономия')).toBeTruthy();
  });

  it('последний ответ ведёт на «Готово» с индексом и наблюдением про самое низкое', async () => {
    renderOverlay();
    answer(/В основном да/);
    await advance(AUTO_ADVANCE_MS);
    answer(/Мало/);
    await advance(AUTO_ADVANCE_MS);
    expect(screen.getByText('Трекер · сегодня')).toBeTruthy();
    expect(screen.getByText('6,0')).toBeTruthy();
    expect(screen.getByText('Ниже всего — автономия. Не вывод, а точка: посмотрим, повторится ли.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Поправить ответы' })).toBeTruthy();
  });

  // QA B-З9: на 5xx оценка ложится в очередь (ratingApi отвечает queued) — «Готово» говорит об этом.
  it('оценка ушла в очередь — «Готово» говорит, что она отправится сама; без очереди — молчит', async () => {
    mockApi.saveRating.mockResolvedValueOnce({ ok: true, allDone: false });
    mockApi.saveRating.mockResolvedValueOnce({ ok: true, allDone: false, queued: true });
    renderOverlay();
    answer(/В основном да/);
    await advance(AUTO_ADVANCE_MS);
    answer(/Мало/);
    await advance(AUTO_ADVANCE_MS);
    expect(screen.getByText('Трекер · сегодня')).toBeTruthy();
    expect(screen.queryByText(/не дошли до сервера/)).toBeNull(); // вторая ещё в debounce
    await advance(500);
    // строка через glue (CompletionScreen): слова те же, пробелы после коротких слов неразрывные
    expect(plainText(screen.getByRole('status'))).toBe(
      'Оценки пока не дошли до сервера. Они сохранены на этом устройстве и отправятся сами',
    );
  });

  it('ответ на более раннюю потребность возвращает к пропущенной, а не завершает', async () => {
    renderOverlay({ initialNeedId: 'autonomy' });
    answer(/Полностью/);
    await advance(AUTO_ADVANCE_MS);
    expect(heading('Привязанность')).toBeTruthy();
  });

  it('новый ответ внутри окна автоперехода не плодит переходы', async () => {
    renderOverlay();
    answer(/Мало/);
    await advance(100);
    answer(/В основном да/);
    await advance(AUTO_ADVANCE_MS);
    expect(heading('Автономия')).toBeTruthy();
    await advance(1000);
    expect(heading('Автономия')).toBeTruthy();
  });

  it('точка во время ожидания отменяет автопереход', async () => {
    renderOverlay();
    answer(/Мало/);
    fireEvent.click(screen.getByRole('button', { name: 'Автономия' }));
    fireEvent.click(screen.getByRole('button', { name: 'Привязанность' }));
    await advance(AUTO_ADVANCE_MS * 2);
    expect(heading('Привязанность')).toBeTruthy();
  });
});

describe('TrackerOverlay — «Пропустить»', () => {
  it('идёт к следующей неоценённой без сохранения и шлёт tracker_skip', async () => {
    renderOverlay();
    fireEvent.click(screen.getByRole('button', { name: 'Пропустить' }));
    expect(heading('Автономия')).toBeTruthy();
    expect(mockApi.trackEvent).toHaveBeenCalledWith('tracker_skip');
    await advance(1000);
    expect(mockApi.saveRating).not.toHaveBeenCalled();
  });

  it('на последней ведёт на «Готово» с «Заполнено N из 5» и «Дооценить»', () => {
    renderOverlay({ initial: { attachment: 6 } });
    fireEvent.click(screen.getByRole('button', { name: 'Пропустить' }));
    expect(screen.getByText(/Остальное можно дооценить позже/)).toBeTruthy();
    expect(screen.queryByText(/Ниже всего/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Дооценить' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Поправить ответы' })).toBeNull();
    expect(screen.getByText('1 из 2')).toBeTruthy();
    expect(screen.getByText('заполнено')).toBeTruthy();
    expect(screen.queryByText('индекс дня из 10')).toBeNull();
    expect(screen.queryByText('—')).toBeNull();
  });

  it('«Дооценить» открывает первую пустую потребность', () => {
    renderOverlay({ initial: { autonomy: 6 } });
    fireEvent.click(screen.getByRole('button', { name: 'Пропустить' }));
    fireEvent.click(screen.getByRole('button', { name: 'Дооценить' }));
    expect(heading('Привязанность')).toBeTruthy();
  });
});

describe('TrackerOverlay — экран «Готово»', () => {
  it('всё оценено при открытии — сразу «Готово»; «Поправить ответы» ведёт к первому вопросу', () => {
    renderOverlay({ initial: { attachment: 4, autonomy: 8 } });
    expect(screen.getByText('Трекер · сегодня')).toBeTruthy();
    expect(screen.getByText('Ниже всего — привязанность. Не вывод, а точка: посмотрим, повторится ли.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Поправить ответы' }));
    expect(heading('Привязанность')).toBeTruthy();
  });

  it('с initialNeedId не перескакивает на «Готово»', () => {
    renderOverlay({ initial: { attachment: 4, autonomy: 8 }, initialNeedId: 'autonomy' });
    expect(heading('Автономия')).toBeTruthy();
  });

  it('столбики по потребностям подписаны словом оценки', () => {
    renderOverlay({ initial: { attachment: 4, autonomy: 8 } });
    expect(screen.getByLabelText('Привязанность: Мало')).toBeTruthy();
    expect(screen.getByLabelText('Автономия: В основном да')).toBeTruthy();
  });

  it('«На главную» закрывает трекер', () => {
    const onClose = vi.fn();
    renderOverlay({ initial: { attachment: 4, autonomy: 8 }, onClose });
    fireEvent.click(screen.getByRole('button', { name: 'На главную' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('«История →» открывает историю и закрывает трекер; без onOpenHistory ссылки нет', () => {
    const onOpenHistory = vi.fn();
    const onClose = vi.fn();
    renderOverlay({ initial: { attachment: 4, autonomy: 8 }, onOpenHistory, onClose });
    fireEvent.click(screen.getByRole('button', { name: 'История →' }));
    expect(onOpenHistory).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    cleanup();
    renderOverlay({ initial: { attachment: 4, autonomy: 8 } });
    expect(screen.queryByRole('button', { name: 'История →' })).toBeNull();
  });

  it('«Заметка» зовёт onOpenNote; рядом кнопка «Поделиться днём»', () => {
    const onOpenNote = vi.fn();
    renderOverlay({ initial: { attachment: 4, autonomy: 8 }, onOpenNote });
    fireEvent.click(screen.getByRole('button', { name: 'Заметка' }));
    expect(onOpenNote).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Поделиться днём')).toBeTruthy();
  });
});

describe('TrackerOverlay — строка «откуда это»', () => {
  it('первый раз (нет оценок, флага нет): строка над вопросом; «Понятно» закрывает и ставит флаг', () => {
    renderOverlay();
    expect(screen.getByText(NOTE)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Понятно' }));
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(localStorage.getItem(TRACKER_ONBOARDING_KEY)).toBe('1');
  });

  it('строка не убегает из-под пальца при первом ответе и уходит вместе с первым вопросом', async () => {
    renderOverlay();
    answer(/Мало/);
    expect(screen.getByText(NOTE)).toBeTruthy();
    await advance(AUTO_ADVANCE_MS);
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('уже есть оценки или флаг стоит — строки нет', () => {
    renderOverlay({ initial: { attachment: 6 } });
    expect(screen.queryByText(NOTE)).toBeNull();
    cleanup();
    localStorage.setItem(TRACKER_ONBOARDING_KEY, '1');
    renderOverlay();
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('трёх шагов старого онбординга нет', () => {
    renderOverlay();
    expect(screen.queryByText('Далее →')).toBeNull();
    expect(screen.queryByText(/по дуге/)).toBeNull();
  });
});

describe('TrackerOverlay — сохранение оценки', () => {
  it('api.saveRating вызывается только после паузы 500мс (debounce)', () => {
    renderOverlay();
    answer(/В основном да/);
    expect(mockApi.saveRating).not.toHaveBeenCalled();
  });

  it('после debounce сохраняет через api и вызывает onSaved', async () => {
    mockApi.saveRating.mockResolvedValue({ ok: true, allDone: true, streak: { count: 3 } });
    const onSaved = vi.fn();
    renderOverlay({ onSaved });
    answer(/В основном да/);
    await advance(500);
    expect(mockApi.saveRating).toHaveBeenCalledWith('attachment', 8, todayStr());
    expect(onSaved).toHaveBeenCalledWith('attachment', { count: 3 });
  });

  it('оценка последнего вопроса не теряется, если «На главную» нажали раньше debounce', async () => {
    renderOverlay({ initial: { attachment: 6 } });
    answer(/Полностью/);
    await advance(AUTO_ADVANCE_MS);
    expect(screen.getByText('Трекер · сегодня')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'На главную' }));
    cleanup();
    await advance(10);
    expect(mockApi.saveRating).toHaveBeenCalledWith('autonomy', 10, todayStr());
  });

  // Плашка «Нет сети» обещает: оценки сохранятся на устройстве и уйдут
  // позже. Раньше без сети запрос не делался вовсе — оценка пропадала с
  // перезагрузкой. Теперь он уходит и, упав, кладёт оценку в офлайн-очередь
  // (shared/api/ratingApi).
  it('офлайн: оценка всё равно уходит в api.saveRating (оттуда — в офлайн-очередь)', async () => {
    renderOverlay(); // TrackerOverlay не смотрит на сеть: запрос уходит всегда
    answer(/В основном да/);
    await advance(500);
    expect(mockApi.saveRating).toHaveBeenCalledWith('attachment', 8, todayStr());
  });

  it('ошибка api.saveRating не роняет компонент, не вызывает onSaved и уходит отчётом наверх (section: tracker)', async () => {
    mockApi.saveRating.mockRejectedValue(new Error('API error: 400'));
    const onSaved = vi.fn();
    renderOverlay({ onSaved });
    answer(/В основном да/);
    await advance(500);
    expect(onSaved).not.toHaveBeenCalled();
    expect(mockReportClientError).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'tracker', message: expect.stringContaining('rating save failed') }),
    );
  });

  // Аудит 2026-11, E4: сервер отказал насовсем — плитка не врёт о сохранённом.
  it('отказ сервера: оценка откатывается к прежней, вопрос открыт снова, видно сообщение', async () => {
    mockApi.saveRating.mockRejectedValue(new Error('API error: 400'));
    const onChange = vi.fn();
    renderOverlay({ initial: { attachment: 4 }, initialNeedId: 'attachment', onChange });
    answer(/Полностью/);
    answer(/В основном да/); // серия касаний: откат к оценке ДО неё, а не к промежуточной
    await advance(AUTO_ADVANCE_MS);
    expect(heading('Автономия')).toBeTruthy();
    await advance(500);
    expect(heading('Привязанность')).toBeTruthy();
    expect(onChange).toHaveBeenLastCalledWith('attachment', 4);
    expect(plainText(screen.getByRole('alert'))).toBe('Эта оценка не сохранилась. Попробуй ответить ещё раз.');
    answer(/Полностью/); // новый ответ убирает сообщение
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('отказ на последнем вопросе возвращает с «Готово» к вопросу без оценки', async () => {
    mockApi.saveRating.mockResolvedValueOnce({ ok: true, allDone: false });
    mockApi.saveRating.mockRejectedValueOnce(new Error('API error: 400'));
    renderOverlay();
    answer(/В основном да/);
    await advance(AUTO_ADVANCE_MS);
    answer(/Мало/);
    await advance(AUTO_ADVANCE_MS);
    expect(screen.getByText('Трекер · сегодня')).toBeTruthy();
    await advance(500);
    expect(heading('Автономия')).toBeTruthy();
    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
  });

  it('контроль: оценка ушла в очередь — отката и сообщения нет', async () => {
    mockApi.saveRating.mockResolvedValue({ ok: true, allDone: false, queued: true });
    renderOverlay({ initial: { attachment: 4 }, initialNeedId: 'attachment' });
    answer(/В основном да/);
    await advance(AUTO_ADVANCE_MS + 500);
    expect(heading('Автономия')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

// Только реальные вчерашние оценки (правило «Никаких хардкод-заглушек»): нет данных — нет пометки.
describe('«вчера» — только из реальных данных', () => {
  it('без вчерашних оценок пометки нет, даже когда сегодня оценка стоит', () => {
    renderOverlay({ initial: { attachment: 5 }, initialNeedId: 'attachment', yesterdayRatings: {} });
    expect(screen.queryByText(/вчера/i)).toBeNull();
  });

  it('с реальной вчерашней оценкой слово помечено «вчера»', () => {
    renderOverlay({ initial: { attachment: 5 }, initialNeedId: 'attachment', yesterdayRatings: { attachment: 3 } });
    const marked = screen.getAllByRole('button').filter((b) => b.textContent?.includes('вчера'));
    expect(marked.map((b) => b.getAttribute('aria-label'))).toEqual(['Мало — 4 из 10']);
  });
});

describe('TrackerOverlay — топбар', () => {
  it('«Закрыть» закрывает трекер', () => {
    const onClose = vi.fn();
    renderOverlay({ onClose });
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('TrackerOverlay — бэкафилл прошлой даты', () => {
  it('подгружает оценки через api.ratings и показывает скелетон вопроса до ответа', () => {
    mockApi.ratings.mockReturnValue(new Promise(() => {}));
    renderOverlay({ date: '2026-07-10' });
    const sk = screen.getByRole('status', { name: 'Загружаются оценки дня' });
    expect(sk.querySelectorAll('.skel').length).toBe(10); // лист: надпись, название, две строки; вопрос; пять ответов
    expect(screen.queryByText('Загрузка…')).toBeNull();
    expect(mockApi.ratings).toHaveBeenCalledWith('2026-07-10');
  });

  it('пока оценки дня грузятся, «Закрыть» уже работает', () => {
    mockApi.ratings.mockReturnValue(new Promise(() => {}));
    const onClose = vi.fn();
    renderOverlay({ date: '2026-07-10', onClose });
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('api.ratings отклонён: ошибка с повтором вместо пустого дня, отчёт наверх; повтор → вопрос', async () => {
    mockApi.ratings.mockRejectedValueOnce(new Error('network')).mockResolvedValue({});
    renderOverlay({ date: '2026-07-10' });
    await act(async () => {});
    expect(screen.queryByRole('status', { name: 'Загружаются оценки дня' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Привязанность' })).toBeNull();
    expect(mockReportClientError).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'tracker.backfill', message: 'tracker.backfill load failed' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await act(async () => {});
    expect(heading('Привязанность')).toBeTruthy();
  });

  it('после загрузки показывает вопрос с датой и без вчерашних пометок и строки «откуда это»', async () => {
    mockApi.ratings.mockResolvedValue({ attachment: 4 });
    renderOverlay({ date: '2026-07-10', yesterdayRatings: { attachment: 3 } });
    await act(async () => {});
    expect(screen.queryByRole('status', { name: 'Загружаются оценки дня' })).toBeNull();
    expect(heading('Привязанность')).toBeTruthy();
    expect(screen.getByText(/10 июля/)).toBeTruthy();
    expect(screen.queryByText(/вчера/)).toBeNull();
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it('ответ сохраняется с датой, автопереход и «Готово» работают так же, «Готово» зовёт onDone', async () => {
    mockApi.ratings.mockResolvedValue({});
    const onDone = vi.fn();
    renderOverlay({ date: '2026-07-10', onDone });
    await act(async () => {});
    answer(/Наполовину/);
    await advance(AUTO_ADVANCE_MS);
    expect(heading('Автономия')).toBeTruthy();
    answer(/Полностью/);
    await advance(AUTO_ADVANCE_MS);
    expect(mockApi.saveRating).toHaveBeenCalledWith('attachment', 6, '2026-07-10');
    expect(screen.getByText('Трекер · 10 июля')).toBeTruthy();
    expect(screen.getByText('8,0')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Готово' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('отказ сохранения бэкафилла: экран жив, оценка снята, отчёт наверх', async () => {
    mockApi.ratings.mockResolvedValue({});
    mockApi.saveRating.mockRejectedValue(new Error('API error: 400'));
    renderOverlay({ date: '2026-07-10' });
    await act(async () => {});
    answer(/Наполовину/);
    await advance(500);
    expect(heading('Привязанность')).toBeTruthy();
    expect(screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(0);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(mockReportClientError).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'tracker', message: expect.stringContaining('backfill rating save failed') }),
    );
  });
});

// Порядок переходов «История →» → «Динамика»: роутер — как в приложении (createBrowserRouter), в jsdom, как в
// браузере, history.go приходит позже отдельной задачей; хост — как AppShell: трекер закрывается, история открывается.
describe('TrackerOverlay — «Готово» → «История →» → «Динамика»', () => {
  const RATED = { attachment: 4, autonomy: 8 };
  function Shell() {
    const [tracker, setTracker] = useState(true);
    const [history, setHistory] = useState(false);
    return (
      <>
        {tracker && <TrackerOverlay needs={NEEDS} ratings={RATED} onChange={vi.fn()} onSaved={vi.fn()}
          onClose={() => setTracker(false)} onOpenHistory={() => { setTracker(false); setHistory(true); }} />}
        {history && <HistorySheet needs={NEEDS} history={[{ date: todayStr(), ratings: RATED }]} historyLoading={false}
          ratings={RATED} childhoodRatings={{}} pendingPlans={[]} todayDate={todayStr()} historyDays={7}
          onClose={() => setHistory(false)} onOpenTracker={() => setTracker(true)} onOpenSchemas={vi.fn()}
          onOpenChildhoodWheel={vi.fn()} onDismissPlan={vi.fn()} onHistoryRefreshed={vi.fn()} />}
      </>
    );
  }

  it('лист потребности остаётся открытым, его «Назад» закрывает только его', async () => {
    vi.useRealTimers(); // переходы истории в jsdom идут задачами, как в браузере
    window.history.replaceState(null, '', '/');
    const router = createBrowserRouter([{ path: '*', element: <Shell /> }]);
    const depth = () => sheetStackOf(router.state.location.state).length;
    const dynamics = () => screen.queryByRole('heading', { name: 'Динамика потребности' });
    // Строка «Дня» — кнопка; у строк скелетона, пока грузится экран истории, роли нет.
    const needRow = () => waitFor(() => {
      const row = document.querySelector('.sd-need-row[role="button"]');
      if (!row) throw new Error('нет строки потребности');
      return row;
    });
    try {
      render(<RouterProvider router={router} />);
      await waitFor(() => expect(depth()).toBe(1)); // запись трекера
      fireEvent.click(screen.getByRole('button', { name: 'История →' }));
      fireEvent.click(await needRow()); // без паузы после «История →»
      await act(() => new Promise((r) => setTimeout(r, 50))); // пришли все отложенные переходы
      expect(dynamics()).toBeTruthy();
      expect(depth()).toBe(2); // запись истории и запись листа потребности
      fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
      await waitFor(() => expect(dynamics()).toBeNull());
      expect(screen.getByRole('heading', { name: /^История/ })).toBeTruthy();
      expect(depth()).toBe(1);
    } finally {
      router.dispose();
    }
  });
});
