// @vitest-environment jsdom
// Компонентные тесты SubscribePage: сабмит формы подписки, honeypot-поле,
// обязательное согласие (consent), ошибка API. Мок '../api' — образец сетапа
// webapp TrackerOverlay.test.tsx.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { SubscribePage } from './SubscribePage';

vi.mock('../api', () => ({
  api: {
    getSubscriptionOptions: vi.fn(),
    getSubscriptionByToken: vi.fn(),
    subscribe: vi.fn(),
    cancelSubscription: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api, reportClientError } from '../api';
import { ApiError } from '../apiClient';
import { glueSpaces } from '../../../shared/src/utils/typo'; // заголовок PaperOutcome склеивает короткие слова
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const OPTIONS = {
  enabled: true,
  options: [
    { period: 'month' as const, price: 299 },
    { period: 'year' as const, price: 2990 },
  ],
};

function resetLocation() {
  window.history.pushState({}, '', '/subscribe');
}

beforeEach(() => {
  vi.clearAllMocks();
  resetLocation();
  mockApi.getSubscriptionOptions.mockResolvedValue(OPTIONS);
});

afterEach(() => {
  cleanup();
  resetLocation();
});

async function renderLoaded() {
  render(<SubscribePage />);
  // Дожидаемся загрузки опций подписки (useEffect -> api.getSubscriptionOptions).
  await screen.findByText('299 ₽');
}

function honeypotInput(container: HTMLElement): HTMLInputElement {
  return container.querySelector('input[type="text"]') as HTMLInputElement;
}

describe('SubscribePage — загрузка опций', () => {
  it('показывает цену выбранного периода после загрузки api.getSubscriptionOptions', async () => {
    await renderLoaded();
    expect(screen.getByText('299 ₽')).toBeTruthy();
  });

  // Правило №14: раньше отказ рисовал «Подписка скоро» и молчал — сбой не отличить от выключенной подписки.
  it('отказ загрузки опций — отчёт наверх и экран сбоя с «Обновить», а не «скоро»', async () => {
    mockApi.getSubscriptionOptions.mockRejectedValue(new ApiError(500, 'boom'));
    render(<SubscribePage />);
    await screen.findByText('Подписка не загрузилась');
    expect(screen.getByRole('alert').textContent).toMatch(/нет\sсоединения\sили\sсбой\sна\sнашей\sстороне/);
    expect(screen.getByRole('button', { name: 'Обновить' })).toBeTruthy();
    expect(screen.queryByText('Подписка скоро')).toBeNull();
    expect(reportClientError).toHaveBeenCalledWith({ message: 'subscription options failed', section: 'subscription', error: expect.objectContaining({ status: 500 }) });
  });

  it('контроль: успех с enabled:false — «Подписка скоро» без отчёта наверх', async () => {
    mockApi.getSubscriptionOptions.mockResolvedValue({ enabled: false, options: [] });
    render(<SubscribePage />);
    await screen.findByText('Подписка скоро');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(reportClientError).not.toHaveBeenCalled();
  });
});

describe('SubscribePage — согласие обязательно', () => {
  it('кнопка «Оформить» задизейблена, пока не отмечено согласие', async () => {
    await renderLoaded();
    const btn = screen.getByRole('button', { name: /Оформить за/ });
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });

  it('после отметки согласия кнопка становится активной', async () => {
    await renderLoaded();
    fireEvent.click(screen.getByRole('checkbox'));
    const btn = screen.getByRole('button', { name: /Оформить за/ });
    expect((btn as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('SubscribePage — сабмит подписки', () => {
  it('вызывает api.subscribe с введённым email, периодом и acceptedOffer=true', async () => {
    mockApi.subscribe.mockResolvedValue({ paymentUrl: null });
    await renderLoaded();
    fireEvent.change(screen.getByPlaceholderText('Email для чека (необязательно)'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Оформить за/ }));

    await act(async () => {});

    expect(mockApi.subscribe).toHaveBeenCalledWith({
      period: 'month',
      email: 'user@example.com',
      acceptedOffer: true,
      website: '',
    });
  });

  it('переключение на «Год» передаёт period: year и годовую цену в тексте кнопки', async () => {
    mockApi.subscribe.mockResolvedValue({ paymentUrl: null });
    await renderLoaded();
    fireEvent.click(screen.getByRole('radio', { name: /Год/ }));
    expect(screen.getByRole('button', { name: /Оформить за 2\s990/ })).toBeTruthy();
  });
});

describe('SubscribePage — honeypot-поле', () => {
  it('значение скрытого honeypot-поля передаётся в api.subscribe как есть', async () => {
    mockApi.subscribe.mockResolvedValue({ paymentUrl: null });
    const { container } = render(<SubscribePage />);
    await screen.findByText('299 ₽');

    fireEvent.change(honeypotInput(container), { target: { value: 'bot-filled' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Оформить за/ }));

    await act(async () => {});

    expect(mockApi.subscribe).toHaveBeenCalledWith(
      expect.objectContaining({ website: 'bot-filled' }),
    );
  });
});

describe('SubscribePage — ошибка API', () => {
  it('ошибка api.subscribe показывает сообщение об ошибке пользователю', async () => {
    mockApi.subscribe.mockRejectedValue(new Error('payment gateway down'));
    await renderLoaded();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Оформить за/ }));

    await screen.findByText('Не получилось. Попробовать ещё раз.');
  });
});

describe('SubscribePage — управление подпиской по токену (сбой ≠ пусто)', () => {
  // Регрессия (правило №14, экран-тупик): раньше `sub === null` на отказе
  // отрисовывал «Загружаем…» навсегда — отказ было не отличить от загрузки.
  it('провал api.getSubscriptionByToken показывает ошибку вместо вечной «Загружаем…»', async () => {
    mockApi.getSubscriptionByToken.mockRejectedValue(new Error('network'));
    window.history.pushState({}, '', '/subscribe?token=tok1');
    render(<SubscribePage />);

    await screen.findByText('Подписка не загрузилась');
    expect(screen.queryByText('Загружаем…')).toBeNull();
    const alert = screen.getByRole('alert'); // сбой объявляется сразу (ревью b28)
    // Заголовок короткий, причина — лидом: вся фраза в h1 давала пять строк на 390.
    expect(alert.querySelector('h1')?.textContent).toMatch(/^Подписка\sне\sзагрузилась$/);
    expect(alert.textContent).toMatch(/Возможно,\sистекла\sссылка\sили\sнет\sсоединения\./);
  });

  // Экран-тупик шлёт отчёт наверх (правило №14, гейт check-dead-end-report):
  // до 2026-11 отказ загрузки был виден только человеку на экране.
  it('отказ загрузки (500) — отчёт наверх с кодом, без токена ссылки', async () => {
    mockApi.getSubscriptionByToken.mockRejectedValue(new ApiError(500, 'boom'));
    window.history.pushState({}, '', '/subscribe?token=tok1');
    render(<SubscribePage />);

    await screen.findByText('Подписка не загрузилась');
    expect(reportClientError).toHaveBeenCalledWith({ message: 'subscription load failed', section: 'subscription', error: expect.objectContaining({ status: 500 }) });
    expect(JSON.stringify(vi.mocked(reportClientError).mock.calls)).not.toContain('tok1');
  });

  it('контроль: 404 (ссылка устарела) — экран ошибки без отчёта наверх', async () => {
    mockApi.getSubscriptionByToken.mockRejectedValue(new ApiError(404, 'not found'));
    window.history.pushState({}, '', '/subscribe?token=tok1');
    render(<SubscribePage />);

    await screen.findByText('Подписка не загрузилась');
    expect(reportClientError).not.toHaveBeenCalled();
  });

  it.each([[404, 'cup'], [500, 'breath']] as const)('сбой загрузки %s — исход на весь экран со знаком %s (устарело — «подожди», сервер — «наша сторона»)', async (code, sign) => {
    mockApi.getSubscriptionByToken.mockRejectedValue(new ApiError(code, 'x'));
    window.history.pushState({}, '', '/subscribe?token=tok1');
    const { container } = render(<SubscribePage />);
    await screen.findByText('Подписка не загрузилась');
    expect(container.querySelector('.pa-outcome-card')?.getAttribute('data-sign')).toBe(sign);
    expect(screen.getByRole('link', { name: 'На главную' }).getAttribute('href')).toBe('/');
  });

  it('загрузка по ссылке — силуэт управления, а не «Загружаем…» текстом', () => {
    mockApi.getSubscriptionByToken.mockReturnValue(new Promise(() => {}));
    window.history.pushState({}, '', '/subscribe?token=tok1');
    render(<SubscribePage />);
    expect(screen.getByRole('status', { name: 'Загружаем…' })).toBeTruthy();
    expect(screen.queryByText('Загружаем…')).toBeNull();
  });

  it('кнопка «Обновить» на экране ошибки перезагружает страницу', async () => {
    // window.location.reload не переопределяется через vi.spyOn в jsdom
    // (навигация — не конфигурируемое свойство) — подменяем сам объект
    // location, как в AuthCallback.test.tsx, и восстанавливаем после теста.
    mockApi.getSubscriptionByToken.mockRejectedValue(new Error('network'));
    window.history.pushState({}, '', '/subscribe?token=tok1');
    const originalLocation = window.location;
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { ...originalLocation, reload } });
    try {
      render(<SubscribePage />);
      await screen.findByText('Подписка не загрузилась');
      fireEvent.click(screen.getByRole('button', { name: 'Обновить' }));
      expect(reload).toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
    }
  });

  it('успешная загрузка подписки по токену показывает управление, а не ошибку', async () => {
    mockApi.getSubscriptionByToken.mockResolvedValue({ status: 'active', period: 'month', amount: 299, nextChargeAt: null });
    window.history.pushState({}, '', '/subscribe?token=tok1');
    render(<SubscribePage />);

    await screen.findByText('Подписка');
    expect(screen.queryByText('Подписка не загрузилась')).toBeNull();
    // Кнопки «На главную» в управлении нет — на компьютере ссылка внизу (A9: token || ret !== 'ok').
    expect(screen.getAllByRole('link', { name: 'На главную' }).map((a) => a.className)).toEqual(['ds-back', 'ap-home']);
  });
});

// security#27: Вебвизор визитки не должен писать ввод email (политика
// конфиденциальности обещает обратное) — метка ym-disable-keys, как у формы записи.
describe('SubscribePage — Вебвизор не пишет ввод', () => {
  it('поле email несёт ym-disable-keys', async () => {
    render(<SubscribePage />);
    const email = (await screen.findByPlaceholderText('Email для чека (необязательно)')) as HTMLInputElement;
    expect(email.type).toBe('email');
    expect(email.className).toContain('ym-disable-keys');
  });
});

describe('SubscribePage — отмена подписки (отказ не глотается, аудит 2026-10-11 frontends#0)', () => {
  const ACTIVE = { status: 'active', period: 'month', amount: 299, nextChargeAt: '2026-11-01T00:00:00Z' };

  async function openManage() {
    mockApi.getSubscriptionByToken.mockResolvedValue(ACTIVE);
    window.history.pushState({}, '', '/subscribe?token=tok1');
    render(<SubscribePage />);
    await screen.findByText(/Следующее списание/);
  }
  const cancelBtn = () => screen.getByRole('button', { name: /Отменить подписку|Отменяю/ }) as HTMLButtonElement;

  it('контроль: успешная отмена показывает «Подписка отменена»', async () => {
    mockApi.cancelSubscription.mockResolvedValue({ ok: true });
    await openManage();
    fireEvent.click(cancelBtn());
    await screen.findByText('Подписка отменена');
    // Отменена — лист Cup, а не «спасибо» со сценой FinalCorners (ревью b28).
    expect(document.querySelector('.pa-outcome-card')?.getAttribute('data-sign')).toBe('cup');
    expect(document.querySelector('.pl2-final-corner--a')).toBeNull();
    expect(screen.getByRole('link', { name: 'Оформить снова' }).getAttribute('href')).toBe('/subscribe');
    expect(mockApi.cancelSubscription).toHaveBeenCalledWith('tok1');
    expect(reportClientError).not.toHaveBeenCalled();
  });

  it('отказ сервера: текст ошибки виден, «Подписка отменена» нет, кнопка снова активна, отчёт наверх', async () => {
    mockApi.cancelSubscription.mockRejectedValue(new ApiError(500, 'Internal server error'));
    await openManage();
    fireEvent.click(cancelBtn());

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Не получилось отменить подписку/);
    expect(alert.textContent).toMatch(/списания не остановлены/);
    expect(alert.querySelector('a')?.getAttribute('href')).toBe('https://t.me/kotlarewski');
    expect(screen.queryByText('Подписка отменена')).toBeNull();
    expect(cancelBtn().disabled).toBe(false);
    expect(cancelBtn().textContent).toBe('Отменить подписку');
    expect(reportClientError).toHaveBeenCalledWith({ message: 'subscription cancel failed', section: 'subscription', error: expect.objectContaining({ status: 500 }) });
  });

  it('в отчёт не попадает токен ссылки', async () => {
    mockApi.cancelSubscription.mockRejectedValue(new ApiError(429, 'tok1 too many'));
    await openManage();
    fireEvent.click(cancelBtn());
    await screen.findByRole('alert');
    expect(JSON.stringify(vi.mocked(reportClientError).mock.calls)).not.toContain('tok1');
  });

  it('сбой без ответа сервера: в отчёте тип сбоя, а не текст ошибки с адресом', async () => {
    // Раньше не-HTTP ошибка уходила своим message — а он может нести адрес с токеном.
    mockApi.cancelSubscription.mockRejectedValue(new TypeError('Failed to fetch /api/subscription/tok1/cancel'));
    await openManage();
    fireEvent.click(cancelBtn());
    await screen.findByRole('alert');
    expect(reportClientError).toHaveBeenCalledWith({ message: 'subscription cancel failed', section: 'subscription', error: expect.anything() });
  });

  it('404: «ссылка устарела», без отчёта наверх (ожидаемый исход)', async () => {
    mockApi.cancelSubscription.mockRejectedValue(new ApiError(404, 'Subscription not found'));
    await openManage();
    fireEvent.click(cancelBtn());

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/Ссылка устарела/);
    expect(alert.textContent).not.toMatch(/Не получилось/);
    expect(screen.queryByText('Подписка отменена')).toBeNull();
    expect(reportClientError).not.toHaveBeenCalled();
  });

  it('пока запрос в полёте, кнопка заблокирована, второй клик не шлёт второй POST', async () => {
    let finish!: (v: { ok: true }) => void;
    mockApi.cancelSubscription.mockReturnValue(new Promise((r) => { finish = r; }));
    await openManage();
    fireEvent.click(cancelBtn());
    expect(cancelBtn().disabled).toBe(true);
    expect(cancelBtn().textContent).toBe('Отменяю…');
    fireEvent.click(cancelBtn());
    expect(mockApi.cancelSubscription).toHaveBeenCalledTimes(1);

    await act(async () => { finish({ ok: true }); });
    await screen.findByText('Подписка отменена');
  });

  it('повторная попытка после отказа убирает старый текст ошибки', async () => {
    mockApi.cancelSubscription.mockRejectedValueOnce(new ApiError(500, 'x')).mockResolvedValueOnce({ ok: true });
    await openManage();
    fireEvent.click(cancelBtn());
    await screen.findByRole('alert');
    fireEvent.click(cancelBtn());
    await screen.findByText('Подписка отменена');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

// #906: страница прижата к верху — шапка «← На главную» на ds-sheet-head/ds-back,
// eyebrow + ds-h1 слева, кнопки — ds-btn--lg; центрирующего .ap-page--center нет.
describe('SubscribePage — шапка и кнопки (#906)', () => {
  it('«скоро»: исход «подожди» (Cup на соломе) с главным действием «Разовый донат» и тихой ссылкой на главную', async () => {
    mockApi.getSubscriptionOptions.mockResolvedValue({ enabled: false, options: [] });
    const { container } = render(<SubscribePage />);
    await screen.findByText('Подписка скоро');
    const card = container.querySelector('.pa-outcome-card')!;
    expect(card.getAttribute('data-sign')).toBe('cup');
    expect((container.querySelector('.pa-outcome') as HTMLElement).style.getPropertyValue('--h')).toBe('70');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Подписка скоро');
    expect(screen.getByRole('link', { name: 'Разовый донат' }).className).toContain('ds-btn ds-btn--lg');
    expect(screen.getByRole('link', { name: 'На главную' }).getAttribute('href')).toBe('/');
    expect(container.querySelector('.ap-page--center, .ap-card, .ap-btn')).toBeNull();
  });

  it('загрузка — силуэт формы (скелетон), а не «Загружаем…» текстом', () => {
    mockApi.getSubscriptionOptions.mockReturnValue(new Promise(() => {}));
    const { container } = render(<SubscribePage />);
    expect(screen.getByRole('status', { name: 'Загружаем…' })).toBeTruthy();
    expect(container.querySelectorAll('.skel').length).toBeGreaterThan(3);
    expect(screen.queryByText('Загружаем…')).toBeNull();
  });

  it('форма: шапка над разворотом, лист-герой со сценой, CTA — ds-btn--accent ds-btn--lg', async () => {
    await renderLoaded();
    const back = screen.getAllByRole('link', { name: 'На главную' })[0];
    expect(back.className).toBe('ds-back');
    expect(back.parentElement!.className).toBe('ds-sheet-head ds-sheet-head--page');
    expect(screen.getAllByRole('link', { name: 'На главную' })[1].className).toBe('ap-home'); // на компьютере — внизу колонки формы, шапка скрыта
    expect(screen.getByRole('button', { name: /Оформить за/ }).className).toContain('ds-btn ds-btn--accent ds-btn--lg');
    expect(document.querySelectorAll('.ap-sheet svg.pl2-final-corner--a, .ap-sheet svg.pl2-final-corner--b')).toHaveLength(2);
  });

  it('тарифы — плитки бумаги: галочка только у выбранного, переключение переносит её', async () => {
    await renderLoaded();
    const plans = () => [...document.querySelectorAll('.ap-plan')];
    expect(plans().map((l) => [l.classList.contains('is-on'), !!l.querySelector('[data-sign="check"], .pp-art')])).toEqual([[true, true], [false, false]]);
    fireEvent.click(screen.getByRole('radio', { name: /Год/ }));
    expect(plans().map((l) => l.classList.contains('is-on'))).toEqual([false, true]);
    expect(plans()[0].querySelector('.pp-art')).toBeNull();
  });
});

describe('SubscribePage — возврат с оплаты (?sub=ok|fail)', () => {
  it('?sub=ok: благодарность и «На главную», формы и alert нет', async () => {
    window.history.pushState({}, '', '/subscribe?sub=ok');
    render(<SubscribePage />);
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(glueSpaces('Спасибо за поддержку!'));
    expect(screen.getByText(/Подписка оформлена/)).toBeTruthy();
    // Письма со ссылкой управления нет (open/backend.md): обещать «пришлём» нельзя,
    // путь к отмене — Telegram.
    expect(screen.queryByText(/пришлём|в настройках/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Telegram' }).getAttribute('href')).toBe('https://t.me/kotlarewski');
    expect(screen.getByRole('link', { name: 'На главную' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /На главную/ }).filter((a) => a.className === 'ap-home')).toHaveLength(0); // под кнопкой не дублируется
    expect(screen.queryByRole('button', { name: /Оформить за/ })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('?sub=fail: alert «Оплата не прошла», форма подписки на месте', async () => {
    window.history.pushState({}, '', '/subscribe?sub=fail');
    await renderLoaded();
    expect(screen.getByRole('alert').textContent!.replace(/\u00a0/g, ' ')).toContain('Оплата не прошла'); // glue: неразрывные пробелы
    expect(screen.getByRole('button', { name: /Оформить за/ })).toBeTruthy();
    expect(screen.queryByText('Спасибо за поддержку!')).toBeNull();
  });
});

// E14 (аудит 2026-11): «Назад» с Robokassa достаёт страницу из bfcache вместе
// с состоянием — кнопка оставалась в «Перехожу к оплате…» и не нажималась.
describe('SubscribePage — возврат «Назад» со страницы оплаты', () => {
  it('pageshow из bfcache снимает «Перехожу к оплате…», кнопка снова жива', async () => {
    mockApi.subscribe.mockReturnValue(new Promise(() => {}));
    await renderLoaded();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /Оформить за/ }));
    expect((screen.getByRole('button', { name: 'Перехожу к оплате…' }) as HTMLButtonElement).disabled).toBe(true);
    act(() => { window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
    expect((screen.getByRole('button', { name: /Оформить за/ }) as HTMLButtonElement).disabled).toBe(false);
  });
});
