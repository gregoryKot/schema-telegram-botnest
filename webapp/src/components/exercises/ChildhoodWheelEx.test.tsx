// @vitest-environment jsdom
// «Колесо детства»: пять ползунков-рейтингов без свободного текста (крисис-
// детекция здесь не нужна — нечего детектить). Проверяем реальный расчёт
// среднего, обе ветки итогового текста и, главное, связку сохранение→открытие:
// повторный заход обязан показать СОХРАНЁННЫЙ результат, а не пятёрки, которые
// при сохранении затёрли бы настоящие ответы (потеря данных, паритет 2026-10).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChildhoodWheelEx } from './ChildhoodWheelEx';
import { AddressFormContext } from '../../utils/addressForm';
import { glue } from '../../../../shared/src/utils/typo';

vi.mock('../../api', () => ({
  api: {
    saveChildhoodRatings: vi.fn(),
    getChildhoodRatings: vi.fn(),
    deleteChildhoodRatings: vi.fn(),
    updateSettings: vi.fn(),
    trackEvent: vi.fn(), // предупреждение моста к терапевту шлёт shown
  },
}));
import { api } from '../../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

function renderEx(onSaved = vi.fn(), onOpenSchemas?: () => void) {
  return render(
    <MemoryRouter>
      <ChildhoodWheelEx onBack={vi.fn()} onSaved={onSaved} onOpenSchemas={onOpenSchemas} />
    </MemoryRouter>,
  );
}

/** Первое прохождение: вступление → ползунки. */
async function openFill() {
  fireEvent.click(await screen.findByRole('button', { name: /Оценить детство/ }));
}

function dragTrackTo(i: number, clientX: number) {
  const track = document.querySelectorAll('.ex2-cw-track')[i] as HTMLDivElement;
  vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({
    left: 0, right: 200, width: 200, top: 0, bottom: 0, height: 0, x: 0, y: 0, toJSON() {},
  } as DOMRect);
  // jsdom не реализует Pointer Capture API — компонент его вызывает при drag-старте.
  track.setPointerCapture = vi.fn();
  // Тап: значение ставит отпускание без сдвига (жест пальца — sliderGesture.ts).
  fireEvent.pointerDown(track, { clientX, pointerId: 1 });
  fireEvent.pointerUp(track, { clientX, pointerId: 1 });
}
const dragFirstTrackTo = (clientX: number) => dragTrackTo(0, clientX);
/** Выставить все пять руками: первую — в firstX, остальные — в середину (100/200 → 5). */
function rateAll(firstX = 100) {
  [firstX, 100, 100, 100, 100].forEach((x, i) => dragTrackTo(i, x));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.saveChildhoodRatings.mockResolvedValue(undefined);
  mockApi.getChildhoodRatings.mockResolvedValue({});
});

afterEach(() => {
  cleanup();
});

describe('ChildhoodWheelEx — первое прохождение', () => {
  it('сначала вступление «откуда и зачем», ползунков ещё нет', async () => {
    renderEx();
    await screen.findByText(/систематически не удовлетворялись в детстве/);
    expect(document.querySelectorAll('.ex2-cw-track').length).toBe(0);
  });

  // BACKLOG «Колесо детства»: ничего не тронув, человек сохранял 5/5/5/5/5 как
  // свои оценки. Середина ползунка — положение, а не ответ.
  it('новый человек: все пять «не оценено», сохранить нельзя, подсказка считает остаток', async () => {
    renderEx();
    await openFill();
    expect(screen.getAllByText('—', { selector: '.ex2-cw-value' }).length).toBe(5);
    const save = screen.getByRole('button', { name: /Посмотреть результат/ }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('Ещё не оценено: 5 из 5');
    dragTrackTo(2, 100);
    expect(screen.getByRole('status').textContent).toBe('Ещё не оценено: 4 из 5');
    expect(screen.getAllByText('5', { selector: '.ex2-cw-value' }).length).toBe(1);
    fireEvent.click(save);
    expect(mockApi.saveChildhoodRatings).not.toHaveBeenCalled();
  });

  it('выставлены все пять — кнопка доступна, подсказки нет, уходят выставленные значения', async () => {
    renderEx();
    await openFill();
    rateAll(20);
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText(/1 зона ниже 5/);
    expect(mockApi.saveChildhoodRatings).toHaveBeenCalledWith({ attachment: 1, autonomy: 5, expression: 5, play: 5, limits: 5 });
  });

  it('примеры раскрываются под потребностью, тап по примеру показывает историю', async () => {
    renderEx();
    await openFill();
    fireEvent.click(screen.getAllByRole('button', { name: /Примеры – как это выглядит в жизни/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: /≈2\/10/ }));
    expect(screen.getByText(/Мама пила/)).toBeTruthy();
  });
});

describe('ChildhoodWheelEx — удаление колеса', () => {
  it('удалил → сервер, зеркало «пройдено» и оценки хоста очищены', async () => {
    mockApi.getChildhoodRatings.mockResolvedValue({ attachment: 2, autonomy: 8, expression: 6, play: 9, limits: 7 });
    mockApi.deleteChildhoodRatings.mockResolvedValue(undefined);
    localStorage.setItem('childhood_wheel_done', '1');
    const onReset = vi.fn();
    render(
      <MemoryRouter>
        <ChildhoodWheelEx onBack={vi.fn()} onReset={onReset} />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Удалить' }));
    const dialog = (await screen.findAllByRole('dialog')).at(-1)!;
    fireEvent.click(within(dialog).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(mockApi.deleteChildhoodRatings).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onReset).toHaveBeenCalled());
    expect(localStorage.getItem('childhood_wheel_done')).toBeNull();
  });
});

describe('ChildhoodWheelEx — повторное открытие (read-after-write)', () => {
  const SAVED = { attachment: 2, autonomy: 8, expression: 6, play: 9, limits: 7 };

  it('сохранённый результат показывается сразу, без вступления и без записи в БД', async () => {
    mockApi.getChildhoodRatings.mockResolvedValue(SAVED);
    renderEx();
    await screen.findByText(/Среднее 6,4\/10/);
    expect(screen.getByRole('button', { name: 'Изменить' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Оценить детство/ })).toBeNull();
    expect(mockApi.saveChildhoodRatings).not.toHaveBeenCalled();
  });

  it('под итогом строка «Колесо детства — самопомощь…», показ уходит с местом childhood_result', async () => {
    mockApi.getChildhoodRatings.mockResolvedValue(SAVED);
    renderEx();
    await screen.findByText(/Среднее 6.4\/10/);
    expect(screen.getByText(/^Колесо детства — самопомощь, не замена терапии\./)).toBeTruthy();
    // shown шлёт useEffect строки TherapyLine: эффект догоняет DOM уже после findByText.
    await waitFor(() =>
      expect(mockApi.trackEvent).toHaveBeenCalledWith('therapy_nudge', { place: 'childhood_result', action: 'shown' }),
    );
  });

  it('«Изменить» открывает ползунки с СОХРАНЁННЫМИ значениями, а не с пятёрками', async () => {
    mockApi.getChildhoodRatings.mockResolvedValue(SAVED);
    renderEx();
    fireEvent.click(await screen.findByRole('button', { name: 'Изменить' }));
    expect(screen.getAllByText('9', { selector: '.ex2-cw-value' }).length).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText(/Среднее 6,4\/10/);
    // Сохранилось ровно то, что было (регресс: раньше уходили пятёрки).
    expect(mockApi.saveChildhoodRatings).toHaveBeenCalledWith(SAVED);
  });

  it('«Отмена» при правке возвращает к сохранённому результату и не пишет в БД', async () => {
    mockApi.getChildhoodRatings.mockResolvedValue(SAVED);
    renderEx();
    fireEvent.click(await screen.findByRole('button', { name: 'Изменить' }));
    dragFirstTrackTo(200);
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    await screen.findByText(/Среднее 6,4\/10/);
    expect(mockApi.saveChildhoodRatings).not.toHaveBeenCalled();
  });

  it('сбой загрузки не подсовывает пятёрки: сообщение и «Повторить»', async () => {
    mockApi.getChildhoodRatings.mockRejectedValueOnce(new Error('offline'));
    mockApi.getChildhoodRatings.mockResolvedValueOnce(SAVED);
    renderEx();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(document.querySelectorAll('.ex2-cw-track').length).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await screen.findByText(/Среднее 6,4\/10/);
  });
});

describe('ChildhoodWheelEx — результат и сохранение (read-after-write)', () => {
  it('все на середине — среднее 5,0/10, все зоны выше 4, блок «Явных провалов нет»', async () => {
    renderEx();
    await openFill();
    rateAll();
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));

    await screen.findByText(/Среднее 5,0\/10/);
    expect(screen.getByText('Явных провалов нет ни в одной зоне')).toBeTruthy();
    expect(screen.queryByText('Схемы, которые могли сформироваться')).toBeNull();
    expect(mockApi.saveChildhoodRatings).toHaveBeenCalledWith({
      attachment: 5, autonomy: 5, expression: 5, play: 5, limits: 5,
    });
  });

  it('onSaved вызывается с реальными оценками, а не с константой', async () => {
    const onSaved = vi.fn();
    renderEx(onSaved);
    await openFill();
    rateAll();
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText(/Среднее 5,0\/10/);
    expect(onSaved).toHaveBeenCalledWith({ attachment: 5, autonomy: 5, expression: 5, play: 5, limits: 5 });
  });

  it('«Изменить» возвращает на экран слайдеров с теми же значениями', async () => {
    renderEx();
    await openFill();
    rateAll();
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText(/Среднее 5,0\/10/);

    fireEvent.click(screen.getByRole('button', { name: 'Изменить' }));
    expect(screen.getByRole('button', { name: /Посмотреть результат/ })).toBeTruthy();
  });

  // Раньше ошибка сохранения молча игнорировалась («best-effort»), и экран
  // всё равно переходил к результату — тот же экран-тупик, что нашли в
  // FlashcardEx (аудит 2026-08-22, находка №2): человек уходит с уверенностью,
  // что колесо сохранено, а на деле запрос не прошёл. useSavingAction теперь
  // держит на экране слайдеров и показывает сообщение об ошибке.
  it('ошибка сохранения показывает сообщение и НЕ переходит к результату', async () => {
    mockApi.saveChildhoodRatings.mockRejectedValue(new Error('offline'));
    const onSaved = vi.fn();
    renderEx(onSaved);
    await openFill();
    rateAll();
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText(/Среднее 5,0\/10/)).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('после ошибки повторное нажатие с рабочей сетью успешно сохраняет (retry)', async () => {
    mockApi.saveChildhoodRatings.mockRejectedValueOnce(new Error('offline'));
    renderEx();
    await openFill();
    rateAll();
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText(/Среднее 5,0\/10/);
  });
});

describe('ChildhoodWheelEx — ты/вы: подсказка «Связать с сегодня»', () => {
  async function renderForm(form: 'ty' | 'vy') {
    render(
      <MemoryRouter>
        <AddressFormContext.Provider value={{ form, setForm: vi.fn() }}>
          <ChildhoodWheelEx onBack={vi.fn()} onSaved={vi.fn()} />
        </AddressFormContext.Provider>
      </MemoryRouter>,
    );
    await openFill();
    rateAll();
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText(/Среднее 5,0\/10/);
  }

  it('форма «ты»', async () => {
    await renderForm('ty');
    expect(screen.getByText(/^Открой дневник за последнюю неделю и сравни/)).toBeTruthy();
  });

  it('форма «вы»', async () => {
    await renderForm('vy');
    expect(screen.getByText(/^Откройте дневник за последнюю неделю и сравните/)).toBeTruthy();
  });
});

describe('ChildhoodWheelEx — низкие зоны', () => {
  it('перетаскивание ползунка ниже 4 показывает текст «дефицита» под вопросом', async () => {
    renderEx();
    await openFill();
    dragFirstTrackTo(20);
    // 20/200 * 10 = 1 → низкая зона (<=4) → показывается low-текст первой потребности.
    expect(screen.getByText(/Взрослый отсутствовал или был непредсказуем/)).toBeTruthy();
  });

  it('низкая зона доезжает до результата: «1 зона ниже 5» и схемы привязанности', async () => {
    renderEx();
    await openFill();
    rateAll(20);
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText(/1 зона ниже 5/);
    expect(screen.getByText('Схемы, которые могли сформироваться')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Покинутость / Нестабильность' })).toBeTruthy();
    expect(screen.queryByText('Явных провалов нет ни в одной зоне')).toBeNull();
  });

  it('тап по схеме открывает её описание', async () => {
    renderEx();
    await openFill();
    rateAll(20);
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Дефективность / Стыд' }));
    // заголовок листа клеит glue: «/» держится с предыдущим словом
    expect(screen.getByRole('heading', { name: glue('Дефективность / Стыд') })).toBeTruthy();
  });

  it('«Подробнее о схемах» зовёт onOpenSchemas', async () => {
    const onOpenSchemas = vi.fn();
    renderEx(vi.fn(), onOpenSchemas);
    await openFill();
    rateAll(20);
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    fireEvent.click(await screen.findByText('Подробнее о схемах'));
    expect(onOpenSchemas).toHaveBeenCalledTimes(1);
  });

  it('без onOpenSchemas ссылки «Подробнее о схемах» нет', async () => {
    renderEx();
    await openFill();
    rateAll(20);
    fireEvent.click(screen.getByRole('button', { name: /Посмотреть результат/ }));
    await screen.findByText('Схемы, которые могли сформироваться');
    expect(screen.queryByText('Подробнее о схемах')).toBeNull();
  });
});

// QA 2026-11, З13: шкала была div с одними pointer-событиями — фокус на неё не
// попадал, без мыши «Посмотреть результат» оставалась недоступной.
describe('ChildhoodWheelEx — с клавиатуры', () => {
  it('пять ползунков с именем потребности получают фокус и проходятся клавишами', async () => {
    renderEx();
    await openFill();
    const sliders = screen.getAllByRole('slider');
    expect(sliders.map((s) => s.getAttribute('aria-label'))).toEqual(
      ['Привязанность', 'Автономия', 'Выражение чувств', 'Спонтанность', 'Самоконтроль'],
    );
    sliders[0].focus();
    expect(document.activeElement).toBe(sliders[0]);
    expect(sliders[0].getAttribute('aria-valuetext')).toBe('не оценено');
    fireEvent.keyDown(sliders[0], { key: 'Enter' }); // неоценённой — середина
    fireEvent.keyDown(sliders[0], { key: 'ArrowLeft' });
    expect(sliders[0].getAttribute('aria-valuenow')).toBe('4');
    fireEvent.keyDown(sliders[1], { key: ' ' });
    fireEvent.keyDown(sliders[2], { key: 'End' });
    fireEvent.keyDown(sliders[3], { key: 'Home' });
    fireEvent.keyDown(sliders[4], { key: 'ArrowRight' });
    const save = screen.getByRole('button', { name: /Посмотреть результат/ }) as HTMLButtonElement;
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    await screen.findByText(/Среднее/);
    expect(mockApi.saveChildhoodRatings).toHaveBeenCalledWith({ attachment: 4, autonomy: 5, expression: 10, play: 0, limits: 6 });
  });
});

// QA 2026-11, З12: подсказки заполнения обращались на «ты» к человеку с формой «вы».
describe('ChildhoodWheelEx — ты/вы на заполнении', () => {
  async function openFillAs(form: 'ty' | 'vy') {
    render(
      <MemoryRouter>
        <AddressFormContext.Provider value={{ form, setForm: vi.fn() }}>
          <ChildhoodWheelEx onBack={vi.fn()} onSaved={vi.fn()} />
        </AddressFormContext.Provider>
      </MemoryRouter>,
    );
    await openFill();
  }

  it('форма «вы»: «Оцените», «Оценивайте», ни одного «Оцени»', async () => {
    await openFillAs('vy');
    expect(screen.getByText(/^Оцените пять базовых потребностей/)).toBeTruthy();
    expect(screen.getByText(/Оценивайте не «как могло быть»/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Оцени(вай)?\s/);
  });

  it('форма «ты»: «Оцени», «Оценивай»', async () => {
    await openFillAs('ty');
    expect(screen.getByText(/^Оцени пять базовых потребностей/)).toBeTruthy();
    expect(screen.getByText(/Оценивай не «как могло быть»/)).toBeTruthy();
  });
});

// Редизайн b19: «Связать с сегодня» на результате — переход в «Историю» трекера. Колесо закрывается своим
// goBack (запись листа снимается), и только потом хост открывает «Историю»: иначе запись колеса осталась бы в
// истории браузера и «Назад» открыло бы его снова.
describe('ChildhoodWheelEx — «Связать с сегодня» и загрузка', () => {
  it('сначала закрывает колесо, затем открывает «Историю»', async () => {
    mockApi.getChildhoodRatings.mockResolvedValue({ attachment: 2, autonomy: 8, expression: 6, play: 9, limits: 7 });
    const order: string[] = [];
    render(
      <MemoryRouter>
        <ChildhoodWheelEx onBack={() => order.push('back')} onOpenToday={() => order.push('today')} />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: /Связать с\sсегодня/ }));
    await waitFor(() => expect(order).toEqual(['back', 'today']));
  });

  it('пока оценки грузятся — силуэт пяти строк и место под сцену, а не пятёрки', () => {
    mockApi.getChildhoodRatings.mockReturnValue(new Promise(() => {}));
    renderEx();
    expect(document.querySelectorAll('.chw-skel-row')).toHaveLength(5);
    expect(document.querySelector('.chw-scene--skel')).not.toBeNull();
    expect(document.querySelectorAll('.ex2-cw-track')).toHaveLength(0);
  });
});
