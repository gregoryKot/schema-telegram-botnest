// @vitest-environment jsdom
// LandingPage — визитка «Табличка на двери»: восемь раскрывающихся строк, запись, футер.
// Логика: раскрытие строк (кнопка + aria-expanded, хэш-ссылка раскрывает свою строку),
// цена из api.getBookingOptions (не из кода), «Записаться» по хосту, цели Метрики, фото.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, act, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from './LandingPage';
import { EDUCATION_GROUPS } from './landing/education';
import { FAQ_ITEMS, WORK_THEMES } from './landing/constants';

vi.mock('../api', () => ({
  api: {
    getBookingOptions: vi.fn(),
    getSiteContent: vi.fn(),
    getSlots: vi.fn().mockResolvedValue([]),
    cancelBooking: vi.fn(),
    bookSlot: vi.fn(),
    listArticles: vi.fn().mockResolvedValue([]),
    trackEvent: vi.fn(),
  },
}));
import { api } from '../api';

// Пояс посетителя мокается: валюта цены берётся из него, а не из TZ раннера
// (CI гоняет vitest и в UTC, и в Australia/Sydney). Дефолт — Москва, рубли.
vi.mock('../../../shared/src/booking/clientTimeZone', async (orig) => ({
  ...(await orig<typeof import('../../../shared/src/booking/clientTimeZone')>()),
  resolveClientTimeZone: vi.fn(() => 'Europe/Moscow'),
}));
import { resolveClientTimeZone } from '../../../shared/src/booking/clientTimeZone';
const mockTz = resolveClientTimeZone as unknown as ReturnType<typeof vi.fn>;
// getByText сворачивает пробельные символы, а разряды ru-RU идут через неразрывный пробел.
const RUB = (n: number) => (n.toLocaleString('ru-RU') + ' ₽').replace(/\s+/g, ' ');

// Тесты лендинга — глазами анонимного посетителя: шлюз Метрики по умолчанию
// считает «сессия возможна» и молчит (решение D-4), поэтому для целей
// публичных страниц сессию объявляем отсутствующей явно.
import { setMetrikaSessionPossible } from '../lib/metrikaGate';
setMetrikaSessionPossible(false);
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

// jsdom не реализует IntersectionObserver (useReveal, useLandingGoals) —
// минимальный мок, как рекомендует сам хук useReveal в комментарии про
// failsafe. Инстансы и их callback сохраняются в статическом поле, чтобы
// тесты на цель prices_view могли дёрнуть пересечение вручную.
class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  callback: IntersectionObserverCallback;
  elements: Element[] = [];
  disconnected = false;
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    MockIntersectionObserver.instances.push(this);
  }
  observe(el: Element) { this.elements.push(el); }
  disconnect() { this.disconnected = true; }
  unobserve() {}
}
vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

// Имитирует реальное поведение браузера: после disconnect() колбэк больше
// не вызывается (наш мок сам по себе этого не гарантирует — this.callback
// вызывается тестом напрямую, а не движком).
function fireIntersection(inst: MockIntersectionObserver, isIntersecting: boolean) {
  if (inst.disconnected) return;
  inst.callback([{ isIntersecting } as IntersectionObserverEntry], inst as unknown as IntersectionObserver);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockTz.mockReturnValue('Europe/Moscow');
  mockApi.getSiteContent.mockResolvedValue({ heroPhoto: null });
  localStorage.clear();
  sessionStorage.clear();
  MockIntersectionObserver.instances = [];
  // Метрика (lib/metrika) грузится реально, не мокается — booking_start
  // проверяет именно дедуп «одна цель за сессию» из trackGoalOnce.
  delete (window as unknown as { __ym_loaded?: boolean }).__ym_loaded;
  delete (window as unknown as { ym?: unknown }).ym;
  document.querySelectorAll('script[src*="mc.yandex.ru"]').forEach((s) => s.remove());
  // jsdom не реализует scrollIntoView — глобальный дефолт-стаб; отдельные
  // тесты ниже переопределяют его точечно на конкретном элементе.
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => cleanup());

function renderPage() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe('LandingPage — цена сессии из реальных данных', () => {
  it('на чистом состоянии (пока API не ответил) показывает дефолт 4000 ₽, а не пусто/NaN', () => {
    mockApi.getBookingOptions.mockReturnValue(new Promise(() => {})); // не резолвится
    renderPage();
    expect(screen.getByText(RUB(4000))).toBeTruthy();
  });

  it('после ответа API цена берётся из SESSION_50, а не из хардкода', async () => {
    mockApi.getBookingOptions.mockResolvedValue([
      { type: 'SESSION_50', label: 'Сессия', durationMin: 50, price: 5500, note: '' },
    ]);
    await act(async () => { renderPage(); });
    expect(screen.getByText('5 500 ₽')).toBeTruthy();
    expect(screen.queryByText(RUB(4000))).toBeNull();
  });

  it('ответ без SESSION_50 не ломает рендер — остаётся дефолтная цена', async () => {
    mockApi.getBookingOptions.mockResolvedValue([
      { type: 'INTRO_15', label: 'Знакомство', durationMin: 15, price: 0, note: '' },
    ]);
    await act(async () => { renderPage(); });
    expect(screen.getByText(RUB(4000))).toBeTruthy();
  });
});

// Решение владельца 2026-10-20: цена сессии по стране посетителя (часовой пояс):
// Россия — рубли и онлайн-оплата, Израиль — шекели, Европа — евро, мир — доллары.
const OPTIONS_BY_CURRENCY = [
  { type: 'INTRO_15', label: 'Знакомство', durationMin: 15, price: 0, prices: { RUB: 0, ILS: 0, EUR: 0, USD: 0 }, note: '' },
  { type: 'SESSION_50', label: 'Сессия', durationMin: 50, price: 4000, prices: { RUB: 4000, ILS: 200, EUR: 65, USD: 70 }, note: '' },
];
const FAQ_ROUBLES = /Оплата картой или СБП при записи/;
const FAQ_ABROAD = /Об оплате договоримся после записи/;

describe('LandingPage — цена по стране посетителя', () => {
  it.each([
    ['Europe/Moscow', RUB(4000)],
    ['Asia/Jerusalem', '200 ₪'],
    ['Europe/Berlin', '65 €'],
    ['America/New_York', '70 $'],
  ])('пояс %s: строка «Сессия» показывает %s из prices ответа API', async (tz, text) => {
    mockTz.mockReturnValue(tz);
    mockApi.getBookingOptions.mockResolvedValue(OPTIONS_BY_CURRENCY);
    await act(async () => { renderPage(); });
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('до ответа API у посетителя из Израиля — дефолт шекелей, а не рубли', () => {
    mockTz.mockReturnValue('Asia/Jerusalem');
    mockApi.getBookingOptions.mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(screen.getByText('200 ₪')).toBeTruthy();
    expect(screen.queryByText(RUB(4000))).toBeNull();
  });

  it('старый ответ без prices — рубли из price, даже если пояс зарубежный', async () => {
    mockTz.mockReturnValue('America/New_York');
    mockApi.getBookingOptions.mockResolvedValue([
      { type: 'SESSION_50', label: 'Сессия', durationMin: 50, price: 5500, note: '' },
    ]);
    await act(async () => { renderPage(); });
    expect(screen.getByText(RUB(5500))).toBeTruthy();
  });

  it('«Знакомство» в строке «Сессия» — 0 в валюте посетителя', async () => {
    mockTz.mockReturnValue('America/New_York');
    mockApi.getBookingOptions.mockResolvedValue(OPTIONS_BY_CURRENCY);
    await act(async () => { renderPage(); });
    expect(screen.getByText('0 $')).toBeTruthy();
  });

  it('FAQ в рублях: про СБП и чек, цена со знаком валюты', async () => {
    mockApi.getBookingOptions.mockResolvedValue(OPTIONS_BY_CURRENCY);
    await act(async () => { renderPage(); });
    const answer = screen.getByText(FAQ_ROUBLES);
    expect(answer.textContent).toContain('(50 минут) – ' + (4000).toLocaleString('ru-RU') + ' ₽.');
    expect(screen.queryByText(FAQ_ABROAD)).toBeNull();
  });

  it('FAQ вне рублей: «об оплате договоримся», без Robokassa/СБП/чека', async () => {
    mockTz.mockReturnValue('Europe/Berlin');
    mockApi.getBookingOptions.mockResolvedValue(OPTIONS_BY_CURRENCY);
    await act(async () => { renderPage(); });
    const answer = screen.getByText(FAQ_ABROAD);
    expect(answer.textContent).toContain('(50 минут) – 65 €.');
    expect(screen.queryByText(FAQ_ROUBLES)).toBeNull();
    expect(screen.queryByText(/Мой налог/)).toBeNull();
  });
});

describe('LandingPage — таблица из восьми строк', () => {
  const labels = ['С чем приходят', 'Подход', 'Обучение', 'Опора', 'Первая встреча', 'Сессия', 'Границы', 'Вопросы'];
  const rowButtons = () => Array.from(document.querySelectorAll<HTMLButtonElement>('.pq-sum'));

  it('восемь строк в порядке наброска, все закрыты', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(rowButtons().map((b) => b.querySelector('.pq-label')!.textContent)).toEqual(labels);
    expect(rowButtons().every((b) => b.getAttribute('aria-expanded') === 'false')).toBe(true);
    expect(document.querySelectorAll('.pq-panel:not([hidden])').length).toBe(0);
  });

  it('нажатие раскрывает панель, второе закрывает; aria-controls ведёт на панель', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const btn = rowButtons()[2];
    const panel = document.getElementById(btn.getAttribute('aria-controls')!)!;
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hasAttribute('hidden')).toBe(false);
    expect(btn.querySelector('.pq-sign')!.textContent).toBe('–');
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hasAttribute('hidden')).toBe(true);
  });

  it('строки раскрываются независимо друг от друга', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    fireEvent.click(rowButtons()[0]);
    fireEvent.click(rowButtons()[7]);
    expect(rowButtons().map((b) => b.getAttribute('aria-expanded'))).toEqual(
      ['true', 'false', 'false', 'false', 'false', 'false', 'false', 'true'],
    );
  });

  it('внутри строк нет вложенных раскрывающихся элементов', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(document.querySelectorAll('.pq-panel button, .pq-panel details').length).toBe(0);
  });

  it('действующие тексты на месте: полные ответы вопросов, образование, телефоны доверия', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(screen.getByText('Что такое схема-терапия?')).toBeTruthy();
    expect(document.getElementById('faq')!.textContent).toContain('Сильнее всего доказательства при расстройствах личности');
    expect(document.getElementById('education')!.textContent).toContain('Московский институт психоанализа');
    expect(document.getElementById('trust')!.textContent).toContain('Шестой год в личной терапии');
    expect(document.getElementById('trust')!.textContent).toContain('выбрал то, что доказано работает.');
    expect(document.querySelector('#trust .pq-answer')!.textContent).toBe('работаю под супервизией (разбираю свою работу с опытным коллегой) и сам шестой год прохожу личную терапию');
    expect(document.getElementById('trust')!.textContent).toContain('супервизионные и интервизионные группы');
    const sos = Array.from(document.querySelectorAll('.pq-sos a')).map((a) => a.getAttribute('href'));
    expect(sos).toEqual(['tel:88001004994', 'tel:88002000122']);
  });
});

describe('LandingPage — фото и плашка', () => {
  it('без фото из админки — /gregory.jpg, плашка под фото из наброска', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(document.querySelector('.pq-photo img')!.getAttribute('src')).toBe('/gregory.jpg');
    expect(screen.getByText('Принимаю онлайн. Камера включена, чай – на ваше усмотрение.')).toBeTruthy();
  });

  it('фото из админки подставляется вместо файла по умолчанию', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    mockApi.getSiteContent.mockResolvedValue({ heroPhoto: '/uploads/hero.jpg' });
    await act(async () => { renderPage(); });
    expect(document.querySelector('.pq-photo img')!.getAttribute('src')).toBe('/uploads/hero.jpg');
  });
});

describe('LandingPage — футер', () => {
  it('реквизиты и ссылки на статьи, отзывы, политику и оферту', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const footer = document.querySelector('footer')!;
    expect(footer.textContent).toContain('Котляревский Григорий Юрьевич · Самозанятый · ИНН 450163793969');
    expect(Array.from(footer.querySelectorAll('a')).map((a) => a.getAttribute('href'))).toEqual(['/articles', '/reviews', '/privacy', '/offer']);
  });
});

// Короткие ответы строк не врут про содержимое: числа берутся из тех же данных, что и панели.
describe('LandingPage — короткие ответы и данные', () => {
  const answerOf = (id: string) => document.querySelector(`#${id} .pq-answer`)!.textContent;

  it('«Обучение»: короткий ответ называет подходы и нейроотличия из данных', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const titles = EDUCATION_GROUPS.flatMap((g) => [g.title, ...g.items.map((i) => i.title)]).join(' ').toLowerCase();
    for (const word of ['схема-терапия', 'майндфулнесс', 'нейроотличия']) expect(titles).toContain(word);
    expect(titles).toContain('когнитивно-поведенческая');
    expect(answerOf('education')).toBe('схема-терапия, КПТ, майндфулнесс, нейроотличия');
  });

  it('«Вопросы»: «семь частых» — столько и вопросов в FAQ_ITEMS', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(FAQ_ITEMS.length).toBe(7);
    expect(answerOf('faq')).toBe('семь частых');
    expect(document.querySelectorAll('#faq .pq-pair').length).toBe(FAQ_ITEMS.length);
  });

  it('«С чем приходят»: названные в ответе темы есть в данных', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(answerOf('work')).toBe('отношения, самооценка, тревога, эмиграция, СДВГ и другое');
    expect(WORK_THEMES.map((t) => t.id)).toEqual(expect.arrayContaining(['relationships', 'self-esteem', 'anxiety', 'emigration', 'neurodivergence']));
    expect(document.getElementById('work')!.textContent).toContain('я сам нейроотличный и с 2018 года живу в эмиграции');
  });
});

// Тема: без выбора человека — тема системы (в хранилище не пишется), кнопка в шапке переключает и сохраняет.
describe('LandingPage — тема', () => {
  const setScheme = (dark: boolean) => { window.matchMedia = vi.fn().mockImplementation((q: string) => ({ matches: dark, media: q, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as unknown as typeof window.matchMedia; };
  const toggleBtn = () => screen.getByRole('button', { name: 'Переключить тему' });
  const origMatchMedia = window.matchMedia;
  afterEach(() => { document.documentElement.removeAttribute('data-theme'); window.matchMedia = origMatchMedia; });

  it('система тёмная, выбора нет: тёмная тема, кнопка «Светлая», localStorage пуст', async () => {
    setScheme(true);
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(toggleBtn().textContent).toBe('Светлая');
    expect(localStorage.getItem('app_theme')).toBeNull();
  });

  it('система светлая: кнопка «Тёмная»; клик включает тёмную и сохраняет выбор', async () => {
    setScheme(false);
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(toggleBtn().textContent).toBe('Тёмная');
    fireEvent.click(toggleBtn());
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('app_theme')).toBe('dark');
    expect(toggleBtn().textContent).toBe('Светлая');
  });

  it('сохранённый выбор важнее системы', async () => {
    setScheme(true);
    localStorage.setItem('app_theme', 'light');
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(toggleBtn().textContent).toBe('Тёмная');
  });

  it('кнопка стоит первой в шапке, перед «Статьи»', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const nav = document.querySelector('.pq-top nav')!;
    expect(nav.firstElementChild).toBe(toggleBtn());
  });
});

// Запись скрыта, пока человек не нажал «Записаться» (или не пришёл по ссылке с #booking).
describe('LandingPage — запись раскрывается по кнопке', () => {
  const originalLocation = window.location;
  const setLoc = (extra: object) => Object.defineProperty(window, 'location', {
    value: { ...originalLocation, hostname: 'kotlarewski.ru', ...extra }, configurable: true, writable: true,
  });
  afterEach(() => { Object.defineProperty(window, 'location', { value: originalLocation, configurable: true, writable: true }); });
  const section = () => document.getElementById('booking')!;
  const buttons = () => [screen.getByText('Записаться на знакомство'), screen.getByText('Записаться')];

  it('закрыта по умолчанию: блок скрыт, у обеих кнопок aria-expanded=false и aria-controls=booking', async () => {
    setLoc({ hash: '' });
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(section().hasAttribute('hidden')).toBe(true);
    for (const b of buttons()) {
      expect(b.getAttribute('aria-expanded')).toBe('false');
      expect(b.getAttribute('aria-controls')).toBe('booking');
    }
  });

  it.each([['Записаться на знакомство'], ['Записаться']])('клик по «%s» раскрывает блок, ставит фокус в имя и не закрывает при повторе', async (label) => {
    setLoc({ hash: '' });
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    fireEvent.click(screen.getByText(label));
    expect(section().hasAttribute('hidden')).toBe(false);
    expect(buttons().every((b) => b.getAttribute('aria-expanded') === 'true')).toBe(true);
    expect(document.activeElement).toBe(document.getElementById('booking-name'));
    fireEvent.click(screen.getByText(label));
    expect(section().hasAttribute('hidden')).toBe(false);
  });

  it('#booking в адресе раскрывает блок при загрузке', async () => {
    setLoc({ hash: '#booking' });
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(section().hasAttribute('hidden')).toBe(false);
  });

  it('смена хэша на #booking раскрывает блок', async () => {
    setLoc({ hash: '' });
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    setLoc({ hash: '#booking' });
    act(() => { window.dispatchEvent(new Event('hashchange')); });
    expect(section().hasAttribute('hidden')).toBe(false);
  });
});

// Телефон: шапка в одну строку (домен и «Записаться»), «Статьи», «Telegram» и тему несёт футер.
describe('LandingPage — шапка и футер на телефоне', () => {
  const origMatchMedia = window.matchMedia;
  afterEach(() => { window.matchMedia = origMatchMedia; });
  const mockPhone = (phone: boolean) => { window.matchMedia = vi.fn().mockImplementation((q: string) => ({ matches: phone && q.includes('max-width: 767px'), media: q, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as unknown as typeof window.matchMedia; };

  it('телефон: в шапке только «Записаться», тема, Telegram и «Статьи» — в футере', async () => {
    mockPhone(true);
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const head = document.querySelector('.pq-top')!;
    expect(Array.from(head.querySelectorAll('a, button')).map((e) => e.textContent)).toEqual(['Записаться']);
    const foot = document.querySelector('.pq-foot')!;
    expect(Array.from(foot.querySelectorAll('a, button')).map((e) => e.textContent)).toEqual(['Тёмная', 'Telegram', 'Статьи', 'Отзывы', 'Политика конфиденциальности', 'Оферта']);
    fireEvent.click(screen.getByRole('button', { name: 'Переключить тему' }));
    expect(localStorage.getItem('app_theme')).toBe('dark');
  });

  it('компьютер: «Статьи», Telegram и тема в шапке, в футере — статьи, отзывы, политика и оферта', async () => {
    mockPhone(false);
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(Array.from(document.querySelectorAll('.pq-top a, .pq-top button')).map((e) => e.textContent)).toEqual(['Тёмная', 'Статьи', 'Telegram', 'Записаться']);
    expect(Array.from(document.querySelectorAll('.pq-foot a, .pq-foot button')).map((e) => e.textContent)).toEqual(['Статьи', 'Отзывы', 'Политика конфиденциальности', 'Оферта']);
  });
});

// Запись физически принимается только на сайте практики: на другом хосте кнопка уводит туда.
describe('LandingPage — «Записаться» ведёт на правильный сайт по хосту', () => {
  const originalLocation = window.location;
  const setHost = (hostname: string) => Object.defineProperty(window, 'location', {
    value: { ...originalLocation, hostname, href: `https://${hostname}/` }, configurable: true, writable: true,
  });
  afterEach(() => {
    Object.defineProperty(window, 'location', { value: originalLocation, configurable: true, writable: true });
  });

  it('на schemehappens.ru (не практика) уводит на сайт практики', async () => {
    setHost('schemehappens.ru');
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    fireEvent.click(screen.getByText('Записаться на знакомство'));
    expect(window.location.href).toBe('https://kotlarewski.gr/#booking');
  });

  it('на самом kotlarewski.ru скроллит к форме на странице, а не уводит', async () => {
    setHost('kotlarewski.ru');
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const scrollSpy = vi.fn();
    document.getElementById('booking')!.scrollIntoView = scrollSpy;
    fireEvent.click(screen.getByText('Записаться на знакомство'));
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(window.location.href).toBe('https://kotlarewski.ru/');
  });
});

// Визитка работает до запуска продукта: ссылок на «Всё по схеме» и вход на ней быть не должно.
describe('LandingPage — визитка без отсылок к приложению', () => {
  it('не упоминает «Всё по схеме», нет «Войти», ссылок на schemehappens.ru и чужих t.me', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    expect(screen.queryByText(/Всё по схеме/)).toBeNull();
    expect(screen.queryByText('Войти')).toBeNull();
    expect(document.querySelectorAll('a[href*="schemehappens.ru"]').length).toBe(0);
    const tgLinks = Array.from(document.querySelectorAll('a[href*="t.me/"]'));
    expect(tgLinks.length).toBeGreaterThan(0);
    for (const a of tgLinks) expect(a.getAttribute('href')).toBe('https://t.me/kotlarewski');
  });
});

// Объявления Директа ведут на #anxiety, #prices и т.п.: строка с таким якорем раскрыта, и к нему прыгает useHashJump.
describe('LandingPage — переход по хэшу при загрузке', () => {
  const originalLocation = window.location;
  const withHash = (hash: string) => Object.defineProperty(window, 'location', {
    value: { ...originalLocation, hash, hostname: 'schemehappens.ru' }, configurable: true, writable: true,
  });
  const restore = () => {
    vi.useRealTimers();
    Object.defineProperty(window, 'location', { value: originalLocation, configurable: true, writable: true });
  };
  async function renderWithHash(hash: string) {
    withHash(hash);
    mockApi.getBookingOptions.mockResolvedValue([]);
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    let utils!: ReturnType<typeof renderPage>;
    act(() => { utils = renderPage(); });
    const target = utils.container.querySelector(hash) as HTMLElement;
    const spy = vi.fn();
    target.scrollIntoView = spy;
    return { spy, utils };
  }

  it.each([
    ['#relationships', 'work'], ['#self-esteem', 'work'], ['#anxiety', 'work'], ['#patterns', 'work'],
    ['#emigration', 'work'], ['#neurodivergence', 'work'], ['#prices', 'prices'], ['#faq', 'faq'],
  ])('ссылка %s раскрывает строку %s', async (hash, rowId) => {
    try {
      const { utils } = await renderWithHash(hash);
      const row = utils.container.querySelector(`#${rowId} .pq-sum`)!;
      expect(row.getAttribute('aria-expanded')).toBe('true');
      expect(utils.container.querySelectorAll('.pq-sum[aria-expanded="true"]').length).toBe(1);
    } finally { restore(); }
  });

  it('прыжок мгновенный и повторяется лестницей, живой скролл её отменяет', async () => {
    try {
      const { spy } = await renderWithHash('#anxiety');
      act(() => { vi.advanceTimersByTime(700); });
      expect(spy).toHaveBeenCalledWith({ behavior: 'instant', block: 'start' });
      const at700 = spy.mock.calls.length;
      act(() => { vi.advanceTimersByTime(2000); });
      expect(spy.mock.calls.length).toBeGreaterThan(at700);
      const before = spy.mock.calls.length;
      act(() => { window.dispatchEvent(new Event('wheel')); vi.runAllTimers(); });
      expect(spy.mock.calls.length).toBe(before);
    } finally { restore(); }
  });

  it('смена хэша на странице раскрывает строку', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    window.history.replaceState({}, '', '/#faq');
    act(() => { window.dispatchEvent(new Event('hashchange')); });
    expect(document.querySelector('#faq .pq-sum')!.getAttribute('aria-expanded')).toBe('true');
    window.history.replaceState({}, '', '/');
  });
});

// Метрика: реальная очередь window.ym.a — дедуп booking_start живёт в trackGoalOnce, мок его не воспроизведёт.
describe('LandingPage — цели Метрики', () => {
  const goalHits = (name: string) =>
    ((window as unknown as { ym?: { a?: unknown[][] } }).ym?.a ?? []).filter((c) => c[1] === 'reachGoal' && c[2] === name);

  it('клик по ссылке t.me/kotlarewski шлёт цель tg_click', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const link = document.querySelector('a[href="https://t.me/kotlarewski"]') as HTMLAnchorElement;
    link.addEventListener('click', (e) => e.preventDefault());
    fireEvent.click(link);
    expect(goalHits('tg_click').length).toBe(1);
  });

  it('две кнопки записи шлют booking_start один раз за сессию', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    fireEvent.click(screen.getByText('Записаться на знакомство'));
    fireEvent.click(screen.getByText('Записаться'));
    expect(goalHits('booking_start').length).toBe(1);
  });

  it('пересечение строки #prices на 50% шлёт цель prices_view один раз', async () => {
    mockApi.getBookingOptions.mockResolvedValue([]);
    await act(async () => { renderPage(); });
    const el = document.getElementById('prices')!;
    const inst = MockIntersectionObserver.instances.find((i) => i.elements.includes(el));
    expect(inst).toBeTruthy();
    act(() => { fireIntersection(inst!, true); fireIntersection(inst!, true); });
    expect(goalHits('prices_view').length).toBe(1);
  });
});
