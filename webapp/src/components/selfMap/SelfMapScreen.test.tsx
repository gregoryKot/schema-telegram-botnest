// @vitest-environment jsdom
// «Моя карта»: три блока из реальных данных, одна главная кнопка по тому, кто вышел вперёд,
// остальное (дорожки, схемы, «что дальше») — под «Подробнее о карте» без нулей и упрёков.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { SelfMapScreen } from './SelfMapScreen';
import { buildMapFocus } from '../../../../shared/src/map/mapFocus';
import { getSchemaById } from '../../schemaTherapyData';
import type { MapInput } from '../../../../shared/src/map/mapVm';
import type { NextStepInput } from '../../../../shared/src/case/caseNextStep';

vi.mock('../path/usePathStep', () => ({ usePathStep: () => ({ step: 3 }) }));
vi.mock('../path/NeedPersonLink', () => ({ NeedPersonLink: () => <button type="button">Мне нужен человек</button> }));

const TODAY = '2026-08-28';
const daysAgo = (n: number): string =>
  new Date(Date.parse(TODAY) - n * 86400000).toISOString().slice(0, 10);

const emptyMap: MapInput = { cases: [], notes: [], warmWords: [], ysqDone: false, today: TODAY };
const emptyNext: NextStepInput = {
  caseCount: 0,
  modeStats: [],
  hasChildMode: false,
  hasCopingMode: false,
  repeatedTrigger: false,
  repeatedNeed: false,
  ysqDone: false,
  today: TODAY,
};
const caseOf = (...modeIds: string[]): MapInput => ({
  ...emptyMap,
  cases: modeIds.map((modeId) => ({ modeId, at: daysAgo(1) })),
});

function renderMap(map: MapInput, next: NextStepInput = emptyNext, over = {}) {
  const props = {
    map,
    next,
    focus: buildMapFocus(map, []),
    origins: { ysqSchemaIds: [], manualSchemaIds: [], ysqDone: false },
    onBack: vi.fn(),
    onReply: vi.fn(),
    onSupport: vi.fn(),
    onNewCase: vi.fn(),
    onPlan: vi.fn(),
    onPickMode: vi.fn(),
    onPickSchema: vi.fn(),
    onOpenPatterns: vi.fn(),
    onStartTest: vi.fn(),
    onNextStep: vi.fn(),
    ...over,
  };
  render(<SelfMapScreen {...props} />);
  return props;
}
const btn = (name: string | RegExp) => screen.queryByRole('button', { name });
const details = () => fireEvent.click(screen.getByRole('button', { name: 'Подробнее о карте' }));

afterEach(cleanup);

describe('SelfMapScreen — три блока', () => {
  it('пустая карта: места под части названы, без нулей; главная — разобрать момент', () => {
    const props = renderMap(emptyMap);
    expect(screen.getByText('Мой путь · 3 из 5')).toBeTruthy();
    expect(document.body.textContent).toContain('Пока молчит.');
    expect(document.body.textContent).toContain('Здоровый Взрослый.');
    expect(screen.getByText('Станет видно после первого разбора.')).toBeTruthy();
    expect(screen.getByText('Станет видно позже.')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/\b0 раз|NaN|undefined/);
    fireEvent.click(btn('Разобрать момент')!);
    expect(props.onNewCase).toHaveBeenCalledTimes(1);
  });

  it('первая часть: имя, «1 раз», дательный падеж и «Ответить этой части»', () => {
    const props = renderMap(caseOf('detached_self_soother'));
    expect(screen.getByRole('heading', { name: 'Отстранённый Самоутешитель' })).toBeTruthy();
    expect(screen.getByText('1 раз')).toBeTruthy();
    expect(document.body.textContent!.replace(/\u00a0/g, ' ')).toContain('Самоутешителю нужна поддержка.');
    fireEvent.click(btn('Ответить этой части')!);
    expect(props.onReply).toHaveBeenCalledTimes(1);
    fireEvent.click(btn('Разобрать новый момент')!);
    expect(props.onNewCase).toHaveBeenCalledTimes(1);
    expect(btn('Мне нужен человек')).toBeTruthy();
  });

  it('заполненная: своя фраза, число ответов и кого прикрывает; разбор один — «Ответить»', () => {
    renderMap({
      ...caseOf('detached_self_soother', 'detached_self_soother', 'lonely_child', 'lonely_child'),
      warmWords: ['Сейчас одиноко. Это можно чувствовать.', 'Я рядом'],
    });
    expect(screen.getByRole('heading', { name: 'Здоровый Взрослый' })).toBeTruthy();
    expect(screen.getByText('«Сейчас одиноко. Это можно чувствовать.»')).toBeTruthy();
    expect(screen.getByText('2 твоих ответа')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Одинокий Ребёнок' })).toBeTruthy();
    expect(screen.getByText('2 раза · с этим лучше не в одиночку')).toBeTruthy();
    expect(btn('Ответить этой части')).toBeTruthy();
    expect(btn('Разобрать новый момент')).toBeTruthy();
  });

  it('вышел детский режим — ему не отвечают: поддержать себя, разбор и человек', () => {
    const props = renderMap({ ...caseOf('lonely_child'), warmWords: ['Я рядом'] });
    expect(screen.getByText('1 раз · с этим лучше не в одиночку')).toBeTruthy();
    expect(btn(/Ответить/)).toBeNull();
    expect(screen.queryByText('Кого прикрывает')).toBeNull();
    expect(btn('Мне нужен человек')).toBeTruthy();
    fireEvent.click(btn('Поддержать себя')!);
    expect(props.onSupport).toHaveBeenCalledTimes(1);
    fireEvent.click(btn('Разобрать новый момент')!);
    expect(props.onNewCase).toHaveBeenCalledTimes(1);
  });
  it('вышел Карающий Критик: поддержать себя, и новый разбор остаётся доступен', () => {
    const props = renderMap(caseOf('punitive_critic', 'lonely_child'));
    expect(screen.queryByText('Кого прикрывает')).toBeNull();
    fireEvent.click(btn('Поддержать себя')!);
    expect(props.onSupport).toHaveBeenCalledTimes(1);
    fireEvent.click(btn('Разобрать новый момент')!);
    expect(props.onNewCase).toHaveBeenCalledTimes(1);
  });

  it('записи только со здоровыми частями — «после первого разбора» не пишется', () => {
    renderMap(caseOf('happy_child'));
    expect(screen.getByText('В записях пока только здоровые части.')).toBeTruthy();
    expect(screen.queryByText('Станет видно после первого разбора.')).toBeNull();
  });
});

describe('SelfMapScreen — «Подробнее о карте»', () => {
  it('свёрнуто по умолчанию; внутри объяснение и режим под своим именем', () => {
    const map = { ...caseOf('detached_protector'), notes: [{ modeId: 'detached_protector', alias: 'Стена', hasCard: false }] };
    const props = renderMap(map);
    expect(screen.queryByText(/не окончательная/)).toBeNull();
    details();
    expect(screen.getByText(/не окончательная/)).toBeTruthy();
    fireEvent.click(document.querySelector('.sm-list .ds-list-title')!);
    expect(props.onPickMode).toHaveBeenCalledWith('detached_protector');
  });

  it('затихший режим показан с давностью, а не вычеркнут', () => {
    renderMap({ ...emptyMap, cases: [{ modeId: 'detached_protector', at: daysAgo(45) }] });
    details();
    expect(screen.getByText(/Не появлялся в записях 45/)).toBeTruthy();
  });

  it('карточка примет без единого разбора — «Карточка режима заполнена, в записях пока нет»', () => {
    renderMap({ ...emptyMap, notes: [{ modeId: 'detached_protector', alias: 'Стена', hasCard: true }] });
    details();
    expect(screen.getByText('Карточка режима заполнена, в записях пока нет')).toBeTruthy();
  });

  it('лишний шаг «что дальше» — тихой ссылкой; повторяющий главную кнопку не показан', () => {
    const stat = { modeId: 'detached_protector', count: 2, hasCard: false, lastAt: daysAgo(1) };
    const props = renderMap(caseOf('detached_protector', 'detached_protector'), { ...emptyNext, caseCount: 2, modeStats: [stat] });
    details();
    // «Где я сейчас» через glue: «в 2 из 2» не рвётся на предлоге и числе
    expect(document.body.textContent).toContain('в\u00a02\u00a0из\u00a02');
    fireEvent.click(screen.getByRole('button', { name: /Заполнить карточку/ }));
    expect(props.onNextStep).toHaveBeenCalledWith('build_card');
    cleanup();
    renderMap(caseOf('detached_protector'), { ...emptyNext, caseCount: 1, modeStats: [{ ...stat, count: 1 }] });
    details();
    expect(btn(/Разобрать ещё один/)).toBeNull();
  });

  it('повторяющийся триггер без теста — подсказка, зачем тест схем', () => {
    renderMap(caseOf('detached_protector'), { ...emptyNext, caseCount: 5, repeatedTrigger: true, modeStats: [{ modeId: 'detached_protector', count: 5, hasCard: true, lastAt: daysAgo(1) }] });
    details();
    expect(document.body.textContent!.replace(/\u00a0/g, ' ')).toContain('Пройди — узнаешь, какие схемы стоят за этим');
  });

  it('схема в «Откуда тянется» открывается тапом', () => {
    const props = renderMap(emptyMap, emptyNext, {
      origins: { ysqSchemaIds: ['abandonment'], manualSchemaIds: [], ysqDone: true },
    });
    details();
    fireEvent.click(screen.getByText(getSchemaById('abandonment')!.name));
    expect(props.onPickSchema).toHaveBeenCalledWith('abandonment');
  });

  it('без схем и без теста строка ведёт в тест, «Все режимы и схемы» — в «Мои паттерны»', () => {
    const props = renderMap(caseOf('detached_protector'));
    details();
    fireEvent.click(screen.getByText('Пройти тест на схемы'));
    expect(props.onStartTest).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText(/Все режимы и схемы/));
    expect(props.onOpenPatterns).toHaveBeenCalledTimes(1);
  });
});
