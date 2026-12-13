// @vitest-environment jsdom
// CommandPalette — быстрый поиск/навигация по ⌘K (0% покрытия). Проверяем:
// список пунктов навигации по умолчанию, фильтрацию по вводу, клавиатурную
// навигацию (стрелки/Enter/Escape), клиентов терапевта из API и переключение
// «кабинет терапевта» — денормализованная сборка rows обязана отражать
// therapistMode/userRole без рассинхрона.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useEffect, useState } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { CommandPalette } from './CommandPalette';
import { DESKTOP_NAV_ITEMS } from './appShell/navItems';
import { Dialog } from './Dialog';
import type { TherapyClientSummary } from '../api';
import { todayCalendarDate } from '../../../shared/src/utils/calendarDate';
import { forEachTimeZone } from '../../../shared/src/utils/timeZone.test-helpers';

const getTherapyClients = vi.fn();
const trackEvent = vi.fn();
vi.mock('../auth/authContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));
vi.mock('../api', () => ({
  api: {
    getConceptIndex: () => Promise.resolve({ clients: [], titles: [] }), getTherapyClients: (...a: unknown[]) => getTherapyClients(...a), trackEvent: (...a: unknown[]) => trackEvent(...a), listArticles: () => Promise.resolve([]),
    getTasks: () => Promise.resolve([]), getPlanHistory: () => Promise.resolve([]),
  },
}));

const HELP = 'Схемы и режимы, упражнения, свои планы и задания, разделы и действия, статьи и настройки';

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  getTherapyClients.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
});

function renderPalette(props: Partial<Parameters<typeof CommandPalette>[0]> = {}) {
  // Палитра кладёт запись истории (useHistorySheet) — нужен роутер.
  return render(
    <MemoryRouter>
      <CommandPalette onNavigate={vi.fn()} onClose={vi.fn()} {...props} />
    </MemoryRouter>,
  );
}

describe('CommandPalette — диалог (К4)', () => {
  // К4 дизайн-аудита 2026-08: панель — role="dialog"/aria-modal.
  it('панель размечена как диалог', () => {
    renderPalette();
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });
});

describe('CommandPalette — навигация', () => {
  it('без ввода показывает все пункты навигации клиента', () => {
    renderPalette();
    for (const label of ['Сегодня', 'Записи', 'Ещё', 'Паттерны', 'Профиль', 'Практики']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  // Раздел зовётся «Практики» везде: в нижней панели, в меню слева и в «Ещё».
  // Палитра одна писала «Практика» — слово для трёх разных сущностей сводили.
  it('раздел практик назван так же, как в меню слева', () => {
    renderPalette();
    const practice = DESKTOP_NAV_ITEMS.find(n => n.id === 'practice')!;
    expect(screen.getByText(practice.label)).toBeTruthy();
    expect(screen.queryByText('Практика')).toBeNull();
  });

  it('клик по пункту навигации зовёт onNavigate с его id и закрывает палитру', () => {
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    renderPalette({ onNavigate, onClose });
    fireEvent.click(screen.getByText('Записи'));
    expect(onNavigate).toHaveBeenCalledWith('diary');
    expect(onClose).toHaveBeenCalled();
  });

  it('в режиме кабинета терапевта (therapistMode) навигация клиента скрыта', () => {
    renderPalette({ therapistMode: true, userRole: 'THERAPIST' });
    expect(screen.queryByText('Записи')).toBeNull();
  });
});

describe('CommandPalette — поиск', () => {
  it('фильтрует пункты по подстроке запроса (регистронезависимо)', () => {
    renderPalette();
    fireEvent.change(screen.getByPlaceholderText('Схема, упражнение, задание, раздел…'), { target: { value: 'дневник' } });
    expect(screen.getByText('Записи')).toBeTruthy();
    expect(screen.queryByText('Сегодня')).toBeNull();
  });

  it('пустой результат поиска показывает «Ничего не нашлось»', () => {
    renderPalette();
    fireEvent.change(screen.getByPlaceholderText('Схема, упражнение, задание, раздел…'), { target: { value: 'zzz-нет-такого' } });
    expect(screen.getByText('Ничего не нашлось')).toBeTruthy();
    expect(screen.getByText('Здесь ищутся: схемы и режимы, упражнения, свои планы и задания, разделы и действия, статьи и настройки')).toBeTruthy();
  });
});

describe('CommandPalette — подпись поля поиска', () => {
  it('клиенту — без слова «клиент»: клиентов у него в палитре нет', () => {
    renderPalette({ userRole: 'CLIENT' });
    expect(screen.getByPlaceholderText('Схема, упражнение, задание, раздел…')).toBeTruthy();
  });

  it('терапевту в режиме клиента — «Клиент, схема, упражнение, раздел…» (короче: на 390 прежняя обрезалась)', () => {
    renderPalette({ userRole: 'THERAPIST' });
    expect(screen.getByPlaceholderText('Клиент, схема, упражнение, раздел…')).toBeTruthy();
  });

  it('в кабинете терапевта — с листами справочника; под полем — что ищется', () => {
    renderPalette({ userRole: 'THERAPIST', therapistMode: true });
    expect(screen.getByPlaceholderText('Клиент, задание, справочник…')).toBeTruthy();
    expect(screen.getByText('Клиенты и их вкладки, задания, листы справочника, разделы и действия, статьи и настройки')).toBeTruthy();
  });

  it('клиенту под полем — что ищется; ввод убирает подсказку', () => {
    renderPalette({ userRole: 'CLIENT' });
    expect(screen.getByText(HELP)).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('Схема, упражнение, задание, раздел…'), { target: { value: 'зап' } });
    expect(screen.queryByText(HELP)).toBeNull();
  });
});

describe('CommandPalette — клавиатура', () => {
  it('Escape закрывает палитру', () => {
    const onClose = vi.fn();
    renderPalette({ onClose });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('Escape над диалогом поверх палитры закрывает только диалог', () => {
    const onClose = vi.fn();
    const onCloseDialog = vi.fn();
    render(
      <MemoryRouter>
        <CommandPalette onNavigate={vi.fn()} onClose={onClose} />
        <Dialog label="Подтверждение" closeOnEscape onClose={onCloseDialog}>
          <button>ок</button>
        </Dialog>
      </MemoryRouter>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseDialog).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Enter выполняет действие выбранной (по умолчанию первой) строки', () => {
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    renderPalette({ onNavigate, onClose });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('today');
    expect(onClose).toHaveBeenCalled();
  });

  it('поле — combobox: activedescendant указывает на выбранную строку; Home и End — первая и последняя', () => {
    renderPalette();
    const input = screen.getByRole('combobox', { name: 'Поиск' });
    const options = screen.getAllByRole('option');
    const active = () => document.getElementById(input.getAttribute('aria-activedescendant') ?? '');
    expect(input.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(active()).toBe(options[0]);
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(window, { key: 'End' });
    expect(active()).toBe(options[options.length - 1]);
    fireEvent.keyDown(window, { key: 'Home' });
    expect(active()).toBe(options[0]);
    fireEvent.change(input, { target: { value: 'а' } });
    expect(fireEvent.keyDown(window, { key: 'End' })).toBe(true); // запрос набран — End остаётся полю
    fireEvent.change(input, { target: { value: 'ыыыыыы' } });
    expect(input.hasAttribute('aria-activedescendant')).toBe(false);
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('выбранная клавиатурой строка прокручивается в видимую область; движение мыши выбирает без прокрутки', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderPalette();
      const options = screen.getAllByRole('option');
      fireEvent.mouseMove(options[2]);
      expect(options[2].getAttribute('aria-selected')).toBe('true');
      expect(scrollIntoView).not.toHaveBeenCalled();
      fireEvent.keyDown(window, { key: 'ArrowDown' });
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.instances[0]).toBe(options[3]);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    } finally {
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  it('ArrowDown двигает выделение на следующую строку перед Enter', () => {
    const onNavigate = vi.fn();
    renderPalette({ onNavigate });
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(onNavigate).toHaveBeenCalledWith('diary');
  });
});

describe('CommandPalette — клиенты терапевта', () => {
  const CLIENT: TherapyClientSummary = {
    telegramId: 42, urlCode: 'aaaaaaec', name: 'Иван', clientAlias: null, streak: 3,
    lastActiveDate: null, todayIndex: null, recentIndexHistory: [],
    relationCreatedAt: '2026-01-01', therapyStartDate: null, nextSession: null,
    meetingDays: [], schemaIds: [],
  };

  it('загружает и показывает клиентов только для роли THERAPIST', async () => {
    getTherapyClients.mockResolvedValue([CLIENT]);
    renderPalette({ userRole: 'THERAPIST' });
    expect(await screen.findByText('Иван')).toBeTruthy();
  });

  // QA 2026-11: «Семен» не находил «Семёна» — поиск общий с кабинетом (searchNormalize).
  it('поиск клиента не различает «е» и «ё» в обе стороны', async () => {
    getTherapyClients.mockResolvedValue([
      { ...CLIENT, telegramId: 1, urlCode: 'aaaaaaab', name: 'Семён' },
      { ...CLIENT, telegramId: 2, urlCode: 'aaaaaaac', name: 'Алена' },
    ]);
    renderPalette({ userRole: 'THERAPIST', therapistMode: true });
    await screen.findByText('Семён');
    const search = screen.getByPlaceholderText('Клиент, задание, справочник…');
    fireEvent.change(search, { target: { value: 'семен' } });
    expect(screen.getAllByText('Семён')[0]).toBeTruthy(); // клиент и следом вкладки его карточки
    expect(screen.queryByText('Алена')).toBeNull();
    fireEvent.change(search, { target: { value: 'Алёна' } });
    expect(screen.getAllByText('Алена')[0]).toBeTruthy();
    expect(screen.queryByText('Семён')).toBeNull();
  });

  // QA 2026-11 (T-19): офлайн-клиент подписывался «Клиент», как подключённый
  // без активности, а в списке он «офлайн». Метка одна — clientStatus.
  it('без активности сегодня — метка списка: «офлайн» у офлайн-карточки, «в приложении» у подключённого', async () => {
    getTherapyClients.mockResolvedValue([
      { ...CLIENT, telegramId: -7, urlCode: 'nnnnnnnh', offline: true, name: 'Офлайн Иван', streak: 0 },
      { ...CLIENT, telegramId: 8, urlCode: 'aaaaaaaj', name: 'Света', daysSinceActive: 3 },
    ]);
    renderPalette({ userRole: 'THERAPIST', therapistMode: true });
    const sub = async (name: string) =>
      (await screen.findByText(name)).parentElement!.querySelector('.cmd-sub')!.textContent;
    expect(await sub('Офлайн Иван')).toBe('офлайн');
    expect(await sub('Света')).toBe('в приложении');
    expect(screen.queryByText('Клиент')).toBeNull();
  });

  it('для роли CLIENT не запрашивает список клиентов', () => {
    renderPalette({ userRole: 'CLIENT' });
    expect(getTherapyClients).not.toHaveBeenCalled();
  });

  it('клик по клиенту зовёт onOpenClient с кодом его карточки', async () => {
    getTherapyClients.mockResolvedValue([CLIENT]);
    const onOpenClient = vi.fn();
    renderPalette({ userRole: 'THERAPIST', onOpenClient });
    await screen.findByText('Иван');
    fireEvent.click(screen.getByText('Иван'));
    expect(onOpenClient).toHaveBeenCalledWith('aaaaaaec');
  });

  // РЕГРЕССИЯ (TZ-класс, инцидент 2026-09-17, QA 2026-10-26): «активен
  // сегодня» сравнивал `lastActiveDate` со своим «сегодня» (местным, потом
  // UTC) — ни то, ни другое не день клиента. Теперь флаг считает сервер по
  // календарю клиента (daysSinceActive === 0), и от зоны терапевта он не
  // зависит. Моменты — там, где зоны расходятся с UTC.
  // Клиент грузится асинхронно (api.getTherapyClients), поэтому первичная
  // загрузка идёт под текущей зоной процесса, а сама проверка по зонам —
  // синхронный пересчёт `rows` (смена текста поиска), чтобы момент смены TZ
  // совпадал с моментом пересчёта «сегодня», а не терялся в микротаске.
  it('клиент, активный сегодня по календарному дню сервера, помечен в любой зоне', async () => {
    const search = () => screen.getByPlaceholderText('Клиент, схема, упражнение, раздел…');
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      for (const moment of ['2026-09-18T23:30:00Z', '2026-09-19T00:30:00Z']) {
        vi.setSystemTime(new Date(moment));
        getTherapyClients.mockResolvedValue([{ ...CLIENT, lastActiveDate: todayCalendarDate(), daysSinceActive: 0 }]);
        const { unmount } = renderPalette({ userRole: 'THERAPIST' });
        await screen.findByText('Иван');

        forEachTimeZone(() => {
          vi.setSystemTime(new Date(moment));
          fireEvent.change(search(), { target: { value: 'ив' } });
          fireEvent.change(search(), { target: { value: '' } });
          // Подпись тихая: без сигнального зелёного класса.
          expect(screen.getByText('Активность сегодня').classList.contains('is-ok')).toBe(false);
        });

        unmount();
      }
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('CommandPalette — вид', () => {
  it('нет плашки «Esc» (на телефоне такой клавиши нет), панель — .cmd-panel', () => {
    renderPalette();
    expect(screen.queryByText('Esc')).toBeNull();
    expect(screen.getByRole('dialog').classList.contains('cmd-panel')).toBe(true);
  });
});

describe('CommandPalette — фон', () => {
  it('клик по затемнённому фону закрывает палитру', () => {
    const onClose = vi.fn();
    renderPalette({ onClose });
    fireEvent.click(screen.getByLabelText('Закрыть'));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('CommandPalette — быстрые действия («+» на телефоне)', () => {
  it('показывает действия общего реестра и зовёт onQuickAction с id', () => {
    const onQuickAction = vi.fn();
    const onClose = vi.fn();
    renderPalette({ onQuickAction, onClose });
    fireEvent.click(screen.getByText('Дыхание 4-4-6'));
    expect(onQuickAction).toHaveBeenCalledWith('breathing');
    expect(onClose).toHaveBeenCalled();
  });

  it('действия находятся поиском по названию группы и подписи', () => {
    renderPalette();
    fireEvent.change(screen.getByPlaceholderText('Схема, упражнение, задание, раздел…'), { target: { value: 'успокоиться' } });
    expect(screen.getByText('Техника «Стоп»')).toBeTruthy();
    expect(screen.queryByText('Трекер потребностей')).toBeNull();
  });

  it('в кабинете терапевта клиентских действий нет', () => {
    renderPalette({ therapistMode: true });
    expect(screen.queryByText('Дыхание 4-4-6')).toBeNull();
  });
});

// Запись истории (docs/open/one-frontend.md, бейслайн history-sheet): палитра
// открывается и с мобильной нижней панели, и «Назад» браузера уводил со
// страницы. Хост здесь настоящий — убирает палитру по onClose, как AppShell.
describe('CommandPalette — «Назад» браузера и запись истории', () => {
  const nav: { back: () => void } = { back: () => {} };
  function BackSpy() {
    const navigate = useNavigate();
    useEffect(() => { nav.back = () => navigate(-1); });
    return null;
  }
  function Host({ onNavigate = vi.fn() }: { onNavigate?: (s: string) => void }) {
    const [open, setOpen] = useState(true);
    return open
      ? <CommandPalette onNavigate={onNavigate} onClose={() => setOpen(false)} />
      : <div>PALETTE-CLOSED</div>;
  }

  it('«Назад» браузера закрывает палитру, а не уводит со страницы', () => {
    render(<MemoryRouter><BackSpy /><Host /></MemoryRouter>);
    expect(screen.getByRole('dialog')).toBeTruthy();
    act(() => nav.back());
    expect(screen.getByText('PALETTE-CLOSED')).toBeTruthy();
  });

  it('действие строки идёт после закрытия палитры (запись уже снята)', () => {
    const log: string[] = [];
    function LoggingHost() {
      const [open, setOpen] = useState(true);
      return open
        ? <CommandPalette onNavigate={(s) => log.push('navigate:' + s)} onClose={() => { log.push('close'); setOpen(false); }} />
        : null;
    }
    render(<MemoryRouter><LoggingHost /></MemoryRouter>);
    fireEvent.click(screen.getByText('Записи'));
    expect(log).toEqual(['close', 'navigate:diary']);
  });
});
