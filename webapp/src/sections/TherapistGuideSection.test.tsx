// @vitest-environment jsdom
// «Справочник» терапевта (#995, шаг 4): пока чанк текстов грузится — силуэт
// списка; потом режимы по группам, схемы по доменам, потребности, техники и «Для
// терапевта». Тап открывает тот же лист, что в схеме случая клиента, но без
// клиента: без «Дать заданием», отметок «Делали сегодня» и истории. События —
// cabinet_guide_*, а не concept_guide_* схемы случая. Разделы — фикстура, не
// тексты shared/src/schemaTherapy/guide/.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { TherapistGuideSection } from './TherapistGuideSection';
import { CABINET_GUIDE_OPEN_EVENT, CABINET_GUIDE_SHEET_EVENTS, CABINET_GUIDE_TABLE_EVENT } from '../../../shared/src/share/analytics';
import { getSchemaById } from '../../../shared/src/schemaTherapy/schemaTherapyData';
import { CONCERN_GROUPS } from './guide/guideReferenceConcerns';
import { PHASES_HINT } from './guide/guideReferencePhases';
import { FIXTURE_PRACTICE_NOTE as NOTE } from '../../../shared/src/therapy/conceptGraph/conceptGuide.fixture';

vi.mock('../../../shared/src/schemaTherapy/guide', async () => {
  const f = await import('../../../shared/src/therapy/conceptGraph/conceptGuide.fixture');
  return {
    modeSchemaLinks: () => [],
    modeConcernLinks: () => [],
    schemaConcernLinks: () => [],
    techniqueUsageGroups: () => [],
    buildModeGuides: () => [f.FIXTURE_GUIDE],
    buildProposedModeGuides: () => [],
    buildSchemaDomainGuides: () => [{ domainId: 'rejection', note: f.FIXTURE_DOMAIN_NOTE, schemas: [f.FIXTURE_SCHEMA_GUIDE] }],
    buildTechniqueGuides: () => f.FIXTURE_TECHNIQUES,
    practiceNotes: () => [f.FIXTURE_PRACTICE_NOTE],
    buildConcernGuides: () => [{
      id: 'bpd', name: 'Пограничное расстройство личности', goal: 'Вырастить Здорового Взрослого',
      essence: 'Нестабильность почти во всём', criteria: ['Пять из девяти признаков'], sources: '[Арнтц ПРЛ, гл. 1]',
    }],
    needGuides: () => [],
    buildPhaseGuides: () => [
      { id: 'overview', name: 'Как устроен путь', goal: 'Карта, а не расписание', essence: 'Фазы условные', sources: '[Кембридж, гл. 1]' },
      {
        id: 'bonding', name: 'Установление связи', goal: 'Безопасность и доверие', essence: 'Первые месяцы работы', tasks: ['Собрать историю'],
        modeIds: ['vulnerable_child', 'нет_такого'], techniques: ['imagery_rescripting'], noteIds: ['group_therapy'], sources: '[Кембридж, гл. 1]',
      },
    ],
    modeGuide: (_tr: unknown, id: string) => (id === 'vulnerable_child' ? f.FIXTURE_GUIDE : null),
    schemaGuide: (_tr: unknown, id: string) =>
      id === 'abandonment' ? { guide: f.FIXTURE_SCHEMA_GUIDE, domainNote: f.FIXTURE_DOMAIN_NOTE } : null,
    techniqueGuide: (_tr: unknown, id: string) => f.FIXTURE_TECHNIQUES.find((t) => t.id === id) ?? null,
  };
});
vi.mock('../api', () => ({ api: { trackEvent: vi.fn(), getConceptIndex: () => Promise.resolve({ clients: [] }), getTherapyClients: () => Promise.resolve([]) } }));
import { api } from '../api';

const trackEvent = api.trackEvent as unknown as ReturnType<typeof vi.fn>;
const tracked = () => trackEvent.mock.calls.map((c) => c[0]);
const SCHEMA_NAME = getSchemaById('abandonment')!.name;

beforeEach(() => vi.clearAllMocks());

async function mount() {
  const view = render(<MemoryRouter><TherapistGuideSection /></MemoryRouter>);
  await screen.findByRole('tab', { name: 'Режимы' });
  return view;
}

/** Тап по карточке группы: записи вкладки видны только после него. */
const openGroup = (title: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${title}`) }));

/** Лист без клиента: ни «Дать заданием», ни отметки техники. */
function expectNoClientControls() {
  expect(screen.queryByRole('button', { name: /Дать заданием/ })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Делали сегодня' })).toBeNull();
  expect(screen.queryByText('Пока не отмечали')).toBeNull();
}

describe('TherapistGuideSection', () => {
  it('пока тексты грузятся — силуэт списка; потом «откуда и зачем» и режимы по группам', async () => {
    const { container } = render(<MemoryRouter><TherapistGuideSection /></MemoryRouter>);
    expect(container.querySelector('.skel')).not.toBeNull();
    expect(screen.queryByRole('tablist')).toBeNull();
    const card = await screen.findByRole('button', { name: /^Детские режимы/ });
    expect(container.querySelector('.skel')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Уязвимый Ребёнок/ })).toBeNull(); // записей до тапа по группе нет
    fireEvent.click(card);
    const group = screen.getByRole('region', { name: 'Детские режимы' });
    expect(within(group).getByRole('button', { name: /^Уязвимый Ребёнок/ })).toBeTruthy();
    // режим без своего раздела в справочнике в список не попадает
    expect(screen.queryByRole('button', { name: 'Одинокий Ребёнок' })).toBeNull();
    expect(screen.getByText(/Что делают со схемами и режимами — по книгам/)).toBeTruthy();
    // оговорка об источниках и адрес для ошибок — сразу под шапкой (на сайте — Telegram автора)
    expect(screen.getByText(/могут содержать ошибки/).textContent).toMatch(/обязательно напиши: @kotlarewski$/);
    expect(screen.getByRole('link', { name: '@kotlarewski' }).getAttribute('href')).toBe('https://t.me/kotlarewski');
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Режимы', 'Схемы', 'Потребности', 'Техники', 'Запросы', 'Путь терапии', 'Для терапевта']);
    expect(tracked()).toEqual([CABINET_GUIDE_OPEN_EVENT]);
  });

  it('лист режима — без заданий и истории; техника из него — без отметки', async () => {
    await mount();
    openGroup('Детские режимы');
    fireEvent.click(screen.getByRole('button', { name: /^Уязвимый Ребёнок/ }));
    const sheet = screen.getByRole('dialog', { name: /^Уязвимый Ребёнок/ });
    expect(within(sheet).getByText('Письмо себе')).toBeTruthy();
    expectNoClientControls();
    fireEvent.click(within(sheet).getByRole('tab', { name: 'На сессии' }));
    fireEvent.click(within(sheet).getByRole('button', { name: 'Работа со стульями' }));
    expect(screen.getByRole('dialog', { name: 'Работа со стульями' })).toBeTruthy();
    expectNoClientControls();
    expect(tracked()).toEqual([CABINET_GUIDE_OPEN_EVENT, CABINET_GUIDE_SHEET_EVENTS.mode, CABINET_GUIDE_SHEET_EVENTS.technique]);
  });

  it('схемы по доменам; лист схемы — без «Дать заданием»', async () => {
    await mount();
    fireEvent.click(screen.getByRole('tab', { name: 'Схемы' }));
    openGroup('Нарушение связи и отвержение');
    const domain = screen.getByRole('region', { name: 'Нарушение связи и отвержение' });
    fireEvent.click(within(domain).getByRole('button', { name: SCHEMA_NAME }));
    const sheet = screen.getByRole('dialog', { name: SCHEMA_NAME });
    expect(within(sheet).getByText('Дневник разлук')).toBeTruthy();
    expectNoClientControls();
    expect(tracked()).toContain(CABINET_GUIDE_SHEET_EVENTS.schema);
  });

  it('«Схемы» → «Таблицей»: описание и три копинга по домену, тап по схеме — её лист; обратно — список', async () => {
    await mount();
    expect(screen.queryByRole('tab', { name: 'Таблицей' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Схемы' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Таблицей' }));
    expect(tracked()).toEqual([CABINET_GUIDE_OPEN_EVENT, CABINET_GUIDE_TABLE_EVENT]);
    const domain = screen.getByRole('region', { name: 'Нарушение связи и отвержение' });
    const row = within(domain).getByRole('row', { name: new RegExp(SCHEMA_NAME) });
    expect(within(row).getByText('Держится за ненадёжных')).toBeTruthy(); // в клетке — выжимка, не полный текст
    expect(within(row).queryByText('Выбирает недоступных партнёров')).toBeNull();
    fireEvent.click(within(row).getByRole('button', { name: /Держится за ненадёжных/ }));
    expect(within(row).getByText('Выбирает недоступных партнёров')).toBeTruthy(); // тап раскрывает полный пример
    expect(within(row).queryByText('Цепляется и контролирует')).toBeNull(); // раскрыта одна клетка
    expect(within(row).getAllByRole('button', { name: /^Про клиента/ })).toHaveLength(1); // «Про клиента» — у раскрытой клетки
    expect(within(domain).getByRole('columnheader', { name: 'Гиперкомпенсация' })).toBeTruthy();
    fireEvent.click(within(row).getByRole('button', { name: new RegExp(SCHEMA_NAME) }));
    expect(screen.getByRole('dialog', { name: SCHEMA_NAME })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Таблицей' }));
    expect(tracked().filter((e) => e === CABINET_GUIDE_TABLE_EVENT)).toHaveLength(1);
    fireEvent.click(screen.getByRole('tab', { name: 'Списком' }));
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('техники — с описанием; лист техники из списка — без отметки', async () => {
    await mount();
    fireEvent.click(screen.getByRole('tab', { name: 'Техники' }));
    expect(screen.queryByRole('button', { name: /^Рескриптинг образов/ })).toBeNull(); // запись — после тапа по группе
    openGroup('Эмпирические'); // группа по полю group
    expect(screen.getByText('Возвращаемся в детскую сцену и меняем её конец.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Рескриптинг образов/ }));
    const sheet = screen.getByRole('dialog', { name: 'Рескриптинг образов' });
    expect(within(sheet).getByText('Найти сцену')).toBeTruthy();
    expectNoClientControls();
    expect(tracked()).toContain(CABINET_GUIDE_SHEET_EVENTS.technique);
  });

  it('«Потребности»: строка с подписью, тап — лист с доменом и схемами; схема открывается поверх, «Закрыть» возвращает к потребности', async () => {
    await mount();
    fireEvent.click(screen.getByRole('tab', { name: 'Потребности' }));
    const rows = screen.getAllByRole('button', { name: /Привязанность/ });
    expect(rows).toHaveLength(1); // потребности без домена со схемами в справочнике в списке нет
    expect(within(rows[0]).getByText('Безопасность и связь')).toBeTruthy();
    fireEvent.click(rows[0]);
    const sheet = screen.getByRole('dialog', { name: 'Привязанность' });
    expect(within(sheet).getByText('Нарушение связи и отвержение')).toBeTruthy();
    expect(tracked()).toContain(CABINET_GUIDE_SHEET_EVENTS.need);
    fireEvent.click(within(sheet).getByRole('button', { name: new RegExp(SCHEMA_NAME.replace('/', '\\/')) }));
    const schema = screen.getByRole('dialog', { name: SCHEMA_NAME });
    expect(sheet.compareDocumentPosition(schema) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); // позже в DOM — выше
    expect(tracked()).toContain(CABINET_GUIDE_SHEET_EVENTS.schema);
    fireEvent.click(within(schema).getByRole('button', { name: 'Закрыть' }));
    expect(screen.getByRole('dialog', { name: 'Привязанность' })).toBeTruthy();
  });

  it('«Для терапевта»: раздел с сутью, тап — лист с пунктами и источниками; «Закрыть» — обратно', async () => {
    await mount();
    fireEvent.click(screen.getByRole('tab', { name: 'Для терапевта' }));
    openGroup('Терапевт и формат');
    const row = screen.getByRole('button', { name: new RegExp(`^${NOTE.title}`) });
    expect(within(row).getByText(NOTE.summary)).toBeTruthy();
    fireEvent.click(row);
    const sheet = screen.getByRole('dialog', { name: NOTE.title });
    expect(within(sheet).getByText('Для терапевта')).toBeTruthy();
    for (const p of NOTE.points) expect(within(sheet).getByText(p)).toBeTruthy();
    fireEvent.click(within(sheet).getByRole('button', { name: /^Источники/ }));
    expect(within(sheet).getByText('Клиническое руководство по схема-терапии, 2020')).toBeTruthy();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(tracked()).toContain(CABINET_GUIDE_SHEET_EVENTS.note);
  });

  it('«Запросы»: подпись «что это и зачем», строка с целью, тап — лист с сутью и критериями; «Закрыть» — обратно', async () => {
    await mount();
    fireEvent.click(screen.getByRole('tab', { name: 'Запросы' }));
    expect(screen.getByRole('button', { name: new RegExp(`^${CONCERN_GROUPS[0].title}`) }).textContent).toContain(CONCERN_GROUPS[0].hint);
    openGroup(CONCERN_GROUPS[0].title);
    const row = screen.getByRole('button', { name: /^Пограничное расстройство личности/ });
    expect(within(row).getByText('Вырастить Здорового Взрослого')).toBeTruthy();
    fireEvent.click(row);
    const sheet = screen.getByRole('dialog', { name: 'Пограничное расстройство личности' });
    expect(within(sheet).getByText('Нестабильность почти во всём')).toBeTruthy();
    fireEvent.click(within(sheet).getByRole('tab', { name: 'Диагностика' }));
    expect(within(sheet).getByRole('region', { name: 'Критерии' })).toBeTruthy();
    expect(within(sheet).getByText('Пять из девяти признаков')).toBeTruthy();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(tracked()).toContain(CABINET_GUIDE_SHEET_EVENTS.concern);
  });

  it('«Путь терапии»: лента с номерами; лист фазы ведёт на режим, технику, заметку и соседний лист — «Закрыть» возвращает к фазе', async () => {
    await mount();
    fireEvent.click(screen.getByRole('tab', { name: 'Путь терапии' }));
    expect(screen.getByText(PHASES_HINT)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Как устроен путь/ }).querySelector('.gr-step')).toBeNull();
    const row = screen.getByRole('button', { name: /Установление связи/ });
    expect(row.querySelector('.gr-step')?.textContent).toBe('1');
    fireEvent.click(row);
    const phase = () => screen.getByRole('dialog', { name: 'Установление связи' });
    expect(within(phase()).getByText('Фаза 1')).toBeTruthy();
    expect(within(phase()).getByText('Собрать историю')).toBeTruthy();
    expect(tracked()).toEqual([CABINET_GUIDE_OPEN_EVENT, CABINET_GUIDE_SHEET_EVENTS.phase]);
    // режим без листа в справочнике в переходы не попадает
    const modes = within(phase()).getByRole('region', { name: 'Режимы' });
    expect([...modes.querySelectorAll('.ds-list-row .ds-list-title')].map((b) => b.textContent)).toEqual(['Уязвимый Ребёнок']);
    const steps: [string, string, string, string][] = [
      ['Режимы', 'Уязвимый Ребёнок', 'Уязвимый Ребёнок', CABINET_GUIDE_SHEET_EVENTS.mode],
      ['Техники', 'Рескриптинг образов', 'Рескриптинг образов', CABINET_GUIDE_SHEET_EVENTS.technique],
      ['Для терапевта', NOTE.title, NOTE.title, CABINET_GUIDE_SHEET_EVENTS.note],
    ];
    for (const [region, link, dialog, event] of steps) {
      fireEvent.click(within(within(phase()).getByRole('region', { name: region })).getByRole('button', { name: new RegExp(`^${link}`) }));
      const over = screen.getByRole('dialog', { name: dialog });
      // под-лист стоит в DOM после листа фазы — при равном z-index он сверху
      expect(phase().compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(tracked()).toContain(event);
      fireEvent.click(within(over).getByRole('button', { name: 'Закрыть' }));
      expect(screen.queryByRole('dialog', { name: dialog })).toBeNull();
      expect(phase()).toBeTruthy();
    }
    fireEvent.click(within(phase()).getByRole('button', { name: 'Раньше: Как устроен путь' }));
    const overview = screen.getByRole('dialog', { name: 'Как устроен путь' });
    expect(within(overview).getByText('Путь терапии')).toBeTruthy();
    expect(within(overview).getByRole('button', { name: 'Дальше: Установление связи' })).toBeTruthy();
    fireEvent.click(within(overview).getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('лист — панель над затемнённым списком: тап по затемнению закрывает её', async () => {
    const { container } = await mount();
    openGroup('Детские режимы');
    fireEvent.click(screen.getByRole('button', { name: /^Уязвимый Ребёнок/ }));
    const scrim = container.querySelector('.cfs-layer > .cfs-scrim')!;
    expect(screen.getByRole('dialog', { name: /^Уязвимый Ребёнок/ }).className).toBe('cfs-panel');
    fireEvent.click(scrim);
    expect(screen.queryByRole('dialog')).toBeNull();
    // список под листом на месте: лист открывается поверх, а не вместо
    expect(screen.getByRole('region', { name: 'Детские режимы' })).toBeTruthy();
  });

  it('поиск — по названиям во всех разделах сразу; без совпадений — так и сказано', async () => {
    await mount();
    const search = screen.getByRole('searchbox', { name: 'Найти в справочнике' });
    fireEvent.change(search, { target: { value: 'СТУЛ' } });
    expect(screen.queryByRole('tablist')).toBeNull();
    const found = screen.getByRole('region', { name: 'Эмпирические' });
    expect(within(found).getByRole('button', { name: /^Работа со стульями/ })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Детские режимы' })).toBeNull(); // режим — только ссылкой в карточке-ответе
    fireEvent.change(search, { target: { value: 'щщщ' } });
    expect(screen.getByText('Ничего не нашлось')).toBeTruthy();
    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByRole('tablist')).toBeTruthy();
  });
});

// Переход из общего поиска (⌘K): состояние маршрута { guideSheet } → открыт лист, состояние очищено.
describe('лист из состояния маршрута', () => {
  function State() {
    return <output data-testid="state">{JSON.stringify(useLocation().state)}</output>;
  }
  const mountAt = async (guideSheet: unknown) => {
    render(<MemoryRouter initialEntries={[{ pathname: '/cabinet/guide', state: { guideSheet } }]}><TherapistGuideSection /><State /></MemoryRouter>);
    await screen.findByRole('tab', { name: 'Режимы' });
  };

  it('открывает лист по виду и id — тем же путём, что тап по строке; состояние маршрута очищается', async () => {
    await mountAt({ kind: 'schema', id: 'abandonment' });
    expect(await screen.findByRole('dialog', { name: SCHEMA_NAME })).toBeTruthy();
    expect(tracked()).toEqual([CABINET_GUIDE_OPEN_EVENT, CABINET_GUIDE_SHEET_EVENTS.schema]);
    expect(screen.getByTestId('state').textContent).not.toContain('guideSheet');
  });

  it('листа с таким id нет — ничего не открывается, состояние всё равно очищено', async () => {
    await mountAt({ kind: 'mode', id: 'no_such_mode' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('state').textContent).toBe('null');
  });
});
