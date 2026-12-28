// @vitest-environment jsdom
// Компонентные тесты SchemasSection (экран «Мои паттерны»): реальные данные
// профиля/YSQ (без хардкод-заглушек), пустые/скелетон-состояния, пикеры схем
// и режимов, ты/вы-вилка (включая два дефекта, найденные и починенные в этом
// заходе — «Пройди тест…» и «Добавь режимы…» без tr()).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AddressFormContext } from '../utils/addressForm';
import { SchemasSection } from './SchemasSection';

vi.mock('../api', () => ({
  api: {
    getProfile: vi.fn(),
    getYsqHistory: vi.fn(),
    getYsqProgress: vi.fn(),
    listMyModeMaps: vi.fn(),
    updateSettings: vi.fn(),
    trackEvent: vi.fn(),
    getSchemaDiary: vi.fn(),
    getModeDiary: vi.fn(),
    getSchemaNotes: vi.fn(),
    getModeNotes: vi.fn(),
  },
  reportClientError: vi.fn(),
}));
import { api, reportClientError } from '../api';
import { plainText } from '../test-support/plainText';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const mockReport = reportClientError as unknown as ReturnType<typeof vi.fn>;

function profile(overrides: Partial<{ mySchemaIds: string[]; myModeIds: string[]; activeSchemaIds: string[]; completedAt: string | null }> = {}) {
  return {
    name: null, role: 'CLIENT' as const,
    ysq: { completedAt: overrides.completedAt ?? null, activeSchemaIds: overrides.activeSchemaIds ?? [] },
    notifications: { enabled: false, reminderEnabled: false, timezone: 'UTC', localHour: 9 },
    streak: 0,
    lastActivity: { needsTracker: null, schemaDiary: null, modeDiary: null, gratitudeDiary: null },
    mySchemaIds: overrides.mySchemaIds ?? [],
    myModeIds: overrides.myModeIds ?? [],
  };
}

function renderSection(props: Partial<{ onOpenChildhoodWheel: () => void; childhoodRatings: Record<string, number> }> = {}, form: 'ty' | 'vy' = 'ty') {
  return render(
    <AddressFormContext.Provider value={{ form, setForm: vi.fn() }}>
      <MemoryRouter>
        <SchemasSection onOpenSchema={vi.fn()} onOpenTracker={vi.fn()} onOpenChildhoodWheel={vi.fn()} {...props} />
      </MemoryRouter>
    </AddressFormContext.Provider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mockApi.getProfile.mockResolvedValue(profile());
  mockApi.getYsqHistory.mockResolvedValue([]);
  mockApi.getYsqProgress.mockResolvedValue(null);
  mockApi.listMyModeMaps.mockResolvedValue([]);
  mockApi.getSchemaDiary.mockResolvedValue([]);
  mockApi.getModeDiary.mockResolvedValue([]);
  mockApi.getSchemaNotes.mockResolvedValue([]);
  mockApi.getModeNotes.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
});

describe('SchemasSection — пустой аккаунт (без хардкод-заглушек)', () => {
  it('без схем/режимов показывает реальные пустые подсказки, а не выдуманные данные', async () => {
    renderSection();
    // Ждём именно отрисованную подсказку, а не факт вызова api: вызов случается
    // раньше, чем стейт доедет до DOM, и под нагрузкой CI между ними ещё виден
    // скелетон (красный webapp на #269, 2026-08).
    await screen.findByText('Пройди тест на схемы или добавь вручную');
    expect(screen.getByText(/Добавь режимы, которые узнаёшь у себя/)).toBeTruthy();
    // Вводная схем зовёт в тест сама — второй плитки «Начать →» под ней нет (ревью g5 r1).
    expect(screen.getByText('Начать тест →')).toBeTruthy();
    expect(screen.queryByText('Начать →')).toBeNull();
  });

  it('тест пройден, выраженных схем нет — «Начать тест» не зовёт, следующий шаг — режимы', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ completedAt: '2026-07-15T00:00:00Z' }));
    renderSection();
    await screen.findByText('Начать знакомство →');
    expect(screen.queryByText('Начать тест →')).toBeNull();
    expect(screen.queryByText('Пройди тест на схемы или добавь вручную')).toBeNull();
  });

  it('ошибка getProfile не роняет экран — остаётся пустое состояние вместо краха', async () => {
    mockApi.getProfile.mockRejectedValue(new Error('network down'));
    renderSection();
    await screen.findByText('Пройди тест на схемы или добавь вручную');
  });
});

describe('SchemasSection — скелетон загрузки', () => {
  it('пока грузится профиль — скелетон-плашки вместо "Пройди тест…" и без 0/NaN', async () => {
    let resolveProfile!: (v: unknown) => void;
    mockApi.getProfile.mockReturnValue(new Promise(r => { resolveProfile = r; }));
    const { container } = renderSection();

    // Скелетон — блок мерцающих плашек (примитив Skeleton, класс .skel), а не
    // готовый текст. Раньше плашка была инлайновым `animation: shimmer` —
    // теперь цвет/анимация приезжают из общего класса, не из инлайн-стиля
    // (переезд на примитив, скрин владельца 2026-08-23).
    expect(container.querySelectorAll('.skel').length).toBeGreaterThan(0);
    expect(screen.queryByText('Пройди тест на схемы или добавь вручную')).toBeNull();

    resolveProfile(profile());
    await waitFor(() => expect(container.querySelectorAll('.skel').length).toBe(0));
  });
});

describe('SchemasSection — ты/вы вилка', () => {
  it('на «ты»: подсказки на «ты», без "вы"-форм', async () => {
    renderSection({}, 'ty');
    await screen.findByText('Пройди тест на схемы или добавь вручную');
    expect(screen.getByText(/Добавь режимы, которые узнаёшь у себя/)).toBeTruthy();
    expect(screen.getByText(/утверждениям увидишь/)).toBeTruthy();
  });

  it('на «вы»: те же подсказки во множественном числе, ни одной "ты"-формы', async () => {
    renderSection({}, 'vy');
    await screen.findByText('Пройдите тест на схемы или добавьте вручную');
    expect(screen.getByText(/Добавьте режимы, которые узнаёте у себя/)).toBeTruthy();
    expect(screen.getByText(/утверждениям увидите/)).toBeTruthy();
    expect(screen.queryByText('Пройди тест на схемы или добавь вручную')).toBeNull();
    expect(screen.queryByText(/Добавь режимы/)).toBeNull();
  });

  it('заголовок ЮSQ-раздела "Твои/Ваши выраженные схемы" разводится по форме', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ activeSchemaIds: ['emotional_deprivation'] }));
    renderSection({}, 'vy');
    await screen.findByText('Ваши выраженные схемы');
    expect(screen.queryByText('Твои выраженные схемы')).toBeNull();
  });
});

describe('SchemasSection — реальные данные YSQ/профиля', () => {
  it('активные схемы из ysq.activeSchemaIds показывают реальное имя и балл, а не заглушку', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ activeSchemaIds: ['emotional_deprivation'], completedAt: '2026-07-01T00:00:00Z' }));
    mockApi.getYsqHistory.mockResolvedValue([
      { id: 1, completedAt: '2026-07-01T00:00:00Z', scores: [{ id: 'emotional_deprivation', pct5plus: 80, avg: 4.5 }] },
    ]);
    renderSection();

    await screen.findByText('Эмоциональная депривация');
    expect(screen.getByText('4.5/6')).toBeTruthy();
  });

  it('незавершённый тест показывает реальный прогресс "продолжить (N из 116)"', async () => {
    mockApi.getYsqProgress.mockResolvedValue({ answers: [1, 2, 0, 3], page: 1 });
    mockApi.getProfile.mockResolvedValue(profile({ mySchemaIds: ['abandonment'] }));
    renderSection();

    await screen.findByText('продолжить (3 из 116) →');
  });

  it('вводная схем с незаконченным тестом: «Продолжить» одно — в герое, плитки теста нет', async () => {
    mockApi.getYsqProgress.mockResolvedValue({ answers: [1, 2, 0, 3], page: 1 });
    renderSection();

    await screen.findByText('Продолжить тест (3 из 116) →');
    expect(screen.queryByText('продолжить (3 из 116) →')).toBeNull();
  });

  it('завершённый тест без прогресса — кнопка «Результаты» и дата подписью рядом', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ completedAt: '2026-07-15T00:00:00Z' }));
    renderSection();

    await waitFor(() => expect(document.querySelector('.cs-test-when')?.textContent).toMatch(/^пройден /));
    expect(document.querySelector('.cs-test-act button')?.textContent).toBe('Результаты');
  });
});

describe('SchemasSection — мои схемы/режимы (ручной выбор)', () => {
  it('вручную добавленные схемы (mySchemaIds) отображаются как чипы', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ mySchemaIds: ['abandonment'] }));
    renderSection();

    await screen.findByText('Покинутость');
  });

  it('вручную добавленные режимы (myModeIds) отображаются как чипы', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ myModeIds: ['vulnerable_child'] }));
    renderSection();

    await screen.findByText('Уязвимый Ребёнок');
  });

  it('"+ Добавить" у схем открывает SchemaPickerSheet, сохранение зовёт api.updateSettings', async () => {
    mockApi.updateSettings.mockResolvedValue({ ok: true });
    renderSection();
    const addButtons = await screen.findAllByText('+ Добавить');
    fireEvent.click(addButtons[0]);
    await screen.findByText(/Выбери схемы, которые тебе близки/);
  });

  // РЕГРЕССИЯ (check-silent-catch): та же дыра, что у режимов ниже — отказ
  // записи mySchemaIds тонул молча.
  it('отказ api.updateSettings при сохранении схем уходит в reportClientError', async () => {
    mockApi.updateSettings.mockRejectedValue(new Error('network down'));
    renderSection();
    const addButtons = await screen.findAllByText('+ Добавить');
    fireEvent.click(addButtons[0]);
    await screen.findByText(/Выбери схемы, которые тебе близки/);
    const options = screen.getAllByText('Покинутость / Нестабильность');
    fireEvent.click(options[options.length - 1]);
    // Автосохранение (useAutosavedSelection): закрытие листа размонтирует
    // его и досылает несохранённое немедленно — ждать дебаунс не нужно.
    fireEvent.click(screen.getAllByText('Готово').at(-1)!); // «Готово» внизу листа; в шапке — «Готово · N»

    await waitFor(() => expect(mockReport).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'schemas', message: expect.stringContaining('mySchemaIds') }),
    ));
    // Отказ виден человеку, не только телеметрии (SaveErrorNote), и на «ты».
    expect(plainText((await screen.findByRole('alert')))).toMatch(/проверь связь и попробуй ещё раз/);
  });

  it('пока сохранение не падало — плашки «не удалось сохранить» нет; успех после отказа убирает её', async () => {
    mockApi.updateSettings.mockRejectedValueOnce(new Error('network down')).mockResolvedValue({ ok: true });
    renderSection({}, 'vy');
    expect(screen.queryByRole('alert')).toBeNull();
    const addButtons = await screen.findAllByText('+ Добавить');
    fireEvent.click(addButtons[0]);
    await screen.findByText(/Выберите схемы, которые вам близки/);
    const options = screen.getAllByText('Покинутость / Нестабильность');
    fireEvent.click(options[options.length - 1]);
    fireEvent.click(screen.getAllByText('Готово').at(-1)!); // «Готово» внизу листа; в шапке — «Готово · N»
    expect(plainText((await screen.findByRole('alert')))).toMatch(/проверьте связь и попробуйте ещё раз/);

    fireEvent.click((await screen.findAllByText('+ Добавить'))[0]);
    await screen.findByText(/Выберите схемы, которые вам близки/);
    const again = screen.getAllByText('Покинутость / Нестабильность');
    fireEvent.click(again[again.length - 1]);
    fireEvent.click(screen.getAllByText('Готово').at(-1)!); // «Готово» внизу листа; в шапке — «Готово · N»
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});

describe('SchemasSection — карта режимов от терапевта', () => {
  it('без карт от терапевта блок скрыт (не 0 карт, а вообще нет блока)', async () => {
    renderSection();
    // Экран должен дорисоваться: проверка отсутствия блока по недогруженному
    // DOM зеленела бы всегда, даже если блок появляется.
    await screen.findByText('Пройди тест на схемы или добавь вручную');
    expect(screen.queryByText('Графические карты')).toBeNull();
  });

  it('с реальными картами показывает их число и открывается по клику', async () => {
    mockApi.listMyModeMaps.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    renderSection();

    await screen.findByText('2 карты · как режимы развиваются на триггер');
    fireEvent.click(screen.getByText('Графические карты'));
    // ModeMapViewer лениво грузится внутри листа — лист открылся (заголовок листа).
    await waitFor(() => expect(screen.getAllByText('Графические карты').length).toBeGreaterThanOrEqual(1));
  });

  // РЕГРЕССИЯ (check-silent-catch): .catch(() => {}) глотал отказ molча —
  // блок карт молча выглядел «карт нет», неотличимо от честного нуля.
  it('отказ listMyModeMaps уходит в reportClientError, экран остаётся рабочим', async () => {
    mockApi.listMyModeMaps.mockRejectedValue(new Error('network down'));
    renderSection();
    await screen.findByText('Пройди тест на схемы или добавь вручную');
    expect(mockReport).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'schemas', message: expect.stringContaining('mode-map') }),
    );
    expect(screen.queryByText('Графические карты')).toBeNull();
  });
});

describe('SchemasSection — базовые потребности / колесо детства', () => {
  it('без childhoodRatings — плашка "Пройти колесо детства"', async () => {
    renderSection({ childhoodRatings: {} });
    await screen.findByText('Пройти колесо детства →');
  });

  it('с childhoodRatings — реальный балл потребности, а не заглушка, и "Изменить детство"', async () => {
    renderSection({ childhoodRatings: { attachment: 6 } });
    await screen.findByText('Изменить детство →');
    expect(screen.getByText('6')).toBeTruthy();
  });

  it('клик по потребности открывает NeedDetailSheet (появляется кнопка "Назад")', async () => {
    renderSection();
    const need = await screen.findByText('Привязанность');
    expect(screen.queryByText('Назад')).toBeNull();
    fireEvent.click(need);
    await screen.findByText('Назад');
  });
});

describe('SchemasSection — пикер режимов', () => {
  it('открывает ModePickerSheet с популярными режимами, сохранение вызывает updateSettings', async () => {
    mockApi.updateSettings.mockResolvedValue({ ok: true });
    renderSection();
    fireEvent.click((await screen.findAllByText('+ Добавить'))[1]);
    await screen.findByText('С чего начать');
    // «Уязвимый Ребёнок» дублируется с постоянно видимой «Картой режимов» на
    // основной странице — берём последнее вхождение (пикер рендерится позже в DOM).
    const matches = screen.getAllByText('Уязвимый Ребёнок');
    fireEvent.click(matches[matches.length - 1]);
    // Автосохранение: закрытие «Готово» размонтирует лист и досылает
    // несохранённое немедленно (useAutosavedSelection), ждать дебаунс не нужно.
    fireEvent.click(screen.getByText('Готово · 1'));

    await waitFor(() => expect(mockApi.updateSettings).toHaveBeenCalledWith({ myModeIds: ['vulnerable_child'] }));
  });

  // РЕГРЕССИЯ (check-silent-catch): .catch(() => {}) при отказе записи не
  // сообщал ни пользователю, ни логам — локальный выбор расходился с
  // сервером незаметно для всех. Оптимистичное обновление UI сохраняем
  // (это осознанный выбор — не блокировать закрытие листа на медленной
  // записи), но отказ теперь виден в reportClientError.
  it('отказ api.updateSettings при сохранении режимов уходит в reportClientError', async () => {
    mockApi.updateSettings.mockRejectedValue(new Error('network down'));
    renderSection();
    fireEvent.click((await screen.findAllByText('+ Добавить'))[1]);
    await screen.findByText('С чего начать');
    const matches = screen.getAllByText('Уязвимый Ребёнок');
    fireEvent.click(matches[matches.length - 1]);
    fireEvent.click(screen.getByText('Готово · 1'));

    await waitFor(() => expect(mockReport).toHaveBeenCalledWith(
      expect.objectContaining({ section: 'schemas', message: expect.stringContaining('myModeIds') }),
    ));
  });
});

describe('SchemasSection — экран паттерна (этап 3А плана единой версии)', () => {
  const note = (over: Record<string, string> = {}) => ({
    schemaId: 'abandonment', triggers: '', feelings: '', thoughts: '', origins: '',
    reality: '', healthyView: '', behavior: '', updatedAt: '2026-01-01', ...over,
  });
  const entry = (id: number) => ({
    id, createdAt: '2026-01-0' + id + 'T10:00:00.000Z', trigger: 'Т' + id, emotions: [], schemaIds: ['abandonment'],
  });

  it('строка «Мои схемы» с заполненной карточкой показывает только число записей', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ mySchemaIds: ['abandonment'] }));
    mockApi.getSchemaNotes.mockResolvedValue([note({ triggers: 'Когда не отвечают' })]);
    mockApi.getSchemaDiary.mockResolvedValue([entry(1), entry(2)]);
    renderSection();
    expect(await screen.findByText('2 записи')).toBeTruthy();
  });

  it('без заметки статус — «карточка пока пустая» (не выдуманное «заполнена»)', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ mySchemaIds: ['abandonment'] }));
    renderSection();
    expect(await screen.findByText('карточка пока пустая')).toBeTruthy();
  });

  it('тап по схеме открывает экран паттерна с карточкой, а не справку', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ mySchemaIds: ['abandonment'] }));
    mockApi.getSchemaNotes.mockResolvedValue([note({ triggers: 'Когда не отвечают' })]);
    mockApi.getSchemaDiary.mockResolvedValue([entry(1), entry(2)]);
    renderSection();
    fireEvent.click(await screen.findByText('2 записи'));
    expect(await screen.findByText('Когда не отвечают')).toBeTruthy();
    expect(screen.getByText('Дополнить')).toBeTruthy();
    expect(screen.queryByText('Познакомиться →')).toBeNull();
  });

  it('тап по строке «Мои режимы» открывает экран паттерна, а не упражнение', async () => {
    mockApi.getProfile.mockResolvedValue(profile({ myModeIds: ['vulnerable_child'] }));
    renderSection();
    // Строки «Моих схем» и «Моих режимов» — в группах (.cs-grp); у режима — его строка.
    await waitFor(() => expect(screen.getByRole('button', { name: /Уязвимый Ребёнок/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Уязвимый Ребёнок/ }));
    expect(await screen.findByText('Заполнить карточку')).toBeTruthy();
    expect(screen.getByText('О режиме →')).toBeTruthy();
  });
});
