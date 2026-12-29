// @vitest-environment jsdom
// «Что случилось» в четыре шага (этап 4 простого клиента): путь целиком, «Не
// похоже», ошибка сохранения, кризис, «ровный день». Состояние потока
// проверяет useCaseQuickFlow.test.ts в shared; здесь — экраны и их связка.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CaseFlowScreen } from './CaseFlowScreen';
import { CRISIS_HOTLINE_DISPLAY, CRISIS_HOTLINES } from '../../utils/crisisMarkers';
import { describeCrisisField } from '../../test-support/crisisCardHarness';
import type { CaseQuickProps } from '../../../../shared/src/case/quick/caseQuick';
import { byPlainText } from '../../test-support/plainText';

const trackEvent = vi.fn();
const getModeDiary = vi.fn();
const getTherapyRelation = vi.fn();
vi.mock('../../api', () => ({
  api: {
    trackEvent: (...args: unknown[]) => trackEvent(...args),
    getModeDiary: () => getModeDiary(),
    getTherapyRelation: () => getTherapyRelation(),
    getSettings: () => Promise.resolve({ therapistShareCards: true }),
    getJourney: () => Promise.resolve({ counts: { trackerDays: 3, cases: 0 }, items: [] }),
  },
  reportClientError: vi.fn(),
}));
vi.mock('../practice/QuickPracticeSheet', () => ({
  QuickPracticeSheet: (p: { id: string; onClose: () => void }) => (
    <button onClick={p.onClose}>practice-{p.id}</button>
  ),
}));

beforeEach(() => {
  localStorage.clear();
  trackEvent.mockClear();
  getModeDiary.mockReset().mockResolvedValue([]);
  getTherapyRelation.mockReset().mockResolvedValue(null);
});
afterEach(() => cleanup());

const SCENE = 'Она ответила одним словом';
const HARD_NOW = 'Тяжело прямо сейчас →';

function props(over: Partial<CaseQuickProps> = {}): CaseQuickProps {
  return {
    onSave: vi.fn().mockResolvedValue(undefined),
    onSaveCard: vi.fn().mockResolvedValue(undefined),
    onOpenMap: vi.fn(),
    onClose: vi.fn(),
    ...over,
  };
}

function renderFlow(over: Partial<CaseQuickProps> = {}) {
  const p = props(over);
  render(
    <MemoryRouter>
      <CaseFlowScreen {...p} />
    </MemoryRouter>,
  );
  return p;
}

const typeScene = (text: string) =>
  fireEvent.change(screen.getByLabelText('Что случилось?'), {
    target: { value: text },
  });
const click = (text: string | RegExp) =>
  fireEvent.click(screen.getByText(text));

/** Сцена → «Страшно, тревожно» → «Свернуть разговор» → итог. */
function driveToResult() {
  typeScene(SCENE);
  click('Дальше');
  click('Страшно, тревожно');
  click('Дальше');
  click('Свернуть разговор');
  click('Дальше');
  click('Не пойму — дальше');
}

describe('CaseFlowScreen — четыре шага и итог', () => {
  it('шаг 1: «Дальше» закрыта, пока поле пусто; подпись и подсказка на месте', () => {
    renderFlow();
    expect(
      screen.getByText(
        'Крупное необязательно. Хватит мелочи: сообщение, взгляд, тишина в ответ.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText('Подробности не нужны — дальше будут вопросы.'),
    ).toBeTruthy();
    expect((screen.getByText('Дальше') as HTMLButtonElement).disabled).toBe(
      true,
    );
    typeScene('   ');
    expect((screen.getByText('Дальше') as HTMLButtonElement).disabled).toBe(
      true,
    );
    typeScene(SCENE);
    expect((screen.getByText('Дальше') as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it('путь целиком: часть простыми словами, «Показать на карте» сохраняет и открывает карту', async () => {
    const p = renderFlow();
    expect(trackEvent).toHaveBeenCalledWith('case_started', {});
    driveToResult();

    // итог: простые слова по предложенному по порыву режиму, имя режима второй строкой
    expect(screen.getByText('Похоже, включилась')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent?.replace(/\u00a0/g, ' ')).toBe(
      'часть, которая уводит подальше от того, что может ранить',
    );
    expect(screen.getByText('в схема-терапии: Избегающий Защитник')).toBeTruthy();
    expect(document.querySelector('.cq-res-about')?.textContent).toBe('Такие части называют режимами. Это часть, а не ты целиком.');
    expect(document.querySelector('.cq-res-scene')?.textContent).toBe(SCENE);
    expect(await screen.findByText('Мой путь · 2 из 5')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Мне нужен человек' })).toBeTruthy();
    // под «Подробнее»: описание, что нужно части (через glue) и остальные ответы
    expect(screen.getByText(/Что здесь нужно:/).textContent).toContain('с\u00a0тем');
    expect(screen.getByText('Страшно, тревожно')).toBeTruthy();
    expect(screen.getByText('свернуть разговор')).toBeTruthy();
    click('Сейчас тяжело — подышать');
    expect(trackEvent).toHaveBeenCalledWith('done_next_step', { from: 'case_result', to: 'practice' });
    click('practice-breathing');
    expect(screen.queryByText('practice-breathing')).toBeNull();

    // до тапа сказано, что он сделает
    expect(document.querySelector('.pt-end > .cq-res-note')?.textContent?.replace(/\u00a0/g, ' ')).toBe(
      'Разбор сохранится, и эта часть появится на карте.',
    );
    click('Показать на карте');
    await vi.waitFor(() => expect(p.onOpenMap).toHaveBeenCalledTimes(1));
    expect(p.onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        modeId: 'avoidant_protector',
        situation: SCENE,
        feelings: 'Страшно, тревожно',
        actions: 'свернуть разговор',
        fromCase: true,
      }),
    );
    // QA 2026-11, К1: разбор дополняет карточку режима, а не переписывает её.
    expect(p.onSaveCard).toHaveBeenCalledWith(
      expect.objectContaining({
        modeId: 'avoidant_protector',
        fillIfEmpty: ['triggers', 'feelings', 'behavior'],
      }),
    );
    expect(trackEvent).toHaveBeenCalledWith('case_finished', {
      modeId: 'avoidant_protector',
    });
    expect(trackEvent).toHaveBeenCalledWith('case_map_opened', { repeat: false });
  });

  it('режим уже встречался за две недели — это уходит и в событие, и в «Записано»', async () => {
    const today = new Date();
    getModeDiary.mockResolvedValue([
      { id: 1, modeId: 'avoidant_protector', createdAt: today.toISOString(), situation: '—' },
      { id: 2, modeId: 'angry_child', createdAt: today.toISOString(), situation: '—' },
    ]);
    const p = renderFlow();
    driveToResult();
    await screen.findByText('Мой путь · 2 из 5');
    click('Показать на карте');
    await vi.waitFor(() => expect(p.onOpenMap).toHaveBeenCalled());
    expect(trackEvent).toHaveBeenCalledWith('case_map_opened', { repeat: true });
    expect(screen.getByText(byPlainText('Избегающий Защитник — уже 2-й раз за две недели. На карте видно, что ещё повторяется рядом.'))).toBeTruthy();
  });

  it('Карающему Критику не отвечают: готовая фраза себе и «Мне нужен человек»', () => {
    renderFlow();
    driveToResult();
    click('Не похоже — выбрать другое');
    click('Знаю режим – выбрать из списка');
    click('Карающий Критик');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('ругает');
    expect(screen.getByText('Скажи это себе, а не ему')).toBeTruthy();
    expect(screen.getByText(/Сейчас тяжело\. Ошибка не делает меня/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Мне нужен человек' })).toBeTruthy();
    expect(screen.queryByText(/Ответить/)).toBeNull();
  });

  it('«Не похоже — выбрать другое»: выбранный режим возвращается на итог и уходит в запись', async () => {
    const p = renderFlow();
    driveToResult();
    click('Не похоже — выбрать другое');
    click('Страшно, тревожно');
    click('Одиноко, страшно, грустно');
    expect(screen.getByText('в схема-терапии: Уязвимый Ребёнок')).toBeTruthy();
    click('Показать на карте');
    await vi.waitFor(() => expect(p.onOpenMap).toHaveBeenCalled());
    expect(p.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ modeId: 'vulnerable_child' }),
    );
    expect(trackEvent).toHaveBeenCalledWith('case_recognized', {
      modeId: 'vulnerable_child',
      agreed: false,
    });
  });

  it('ошибка сохранения: остаёмся на итоге со строкой ошибки, повтор проходит', async () => {
    const onSave = vi
      .fn()
      .mockRejectedValueOnce(new Error('net'))
      .mockResolvedValue(undefined);
    const p = renderFlow({ onSave });
    driveToResult();
    click('Показать на карте');
    await screen.findByText(/Не удалось сохранить/);
    expect(screen.getByText('Похоже, включилась')).toBeTruthy();
    expect(p.onOpenMap).not.toHaveBeenCalled();
    click('Показать на карте');
    await vi.waitFor(() => expect(p.onOpenMap).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it('«Своё…» в теле и порыве попадает в итог и запись', async () => {
    const p = renderFlow();
    typeScene(SCENE);
    click('Дальше');
    click('Страшно, тревожно');
    fireEvent.change(screen.getByPlaceholderText('Например: сжало в груди'), {
      target: { value: 'сжало горло' },
    });
    click('Дальше');
    fireEvent.change(
      screen.getByPlaceholderText('Например: хотелось всё бросить'),
      { target: { value: 'исчезнуть' } },
    );
    click('Дальше');
    click('Не пойму — дальше');
    expect(screen.getByText(/сжало горло/)).toBeTruthy();
    click('Показать на карте');
    await vi.waitFor(() => expect(p.onOpenMap).toHaveBeenCalled());
    expect(p.onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        bodyFeelings: 'сжало горло',
        actions: 'исчезнуть',
      }),
    );
  });

  it('«Назад» ведёт по шагам, текст сцены на месте; с первого шага — выход', () => {
    const p = renderFlow();
    typeScene(SCENE);
    click('Дальше');
    fireEvent.click(screen.getAllByText('Назад')[0]);
    expect(
      (screen.getByLabelText('Что случилось?') as HTMLTextAreaElement).value,
    ).toBe(SCENE);
    click('Назад');
    expect(p.onClose).toHaveBeenCalled();
  });

  it('«Дальше» на втором шаге закрыта, пока не выбраны ворота; тело появляется после выбора', () => {
    renderFlow();
    typeScene(SCENE);
    click('Дальше');
    expect((screen.getByText('Дальше') as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(screen.queryByPlaceholderText('Например: сжало в груди')).toBeNull();
    click('Грустно, одиноко');
    expect(screen.getByPlaceholderText('Например: сжало в груди')).toBeTruthy();
    expect((screen.getByText('Дальше') as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  // Бэклог «Разбор случая, четыре дырки», п. 4: черновик подхватывался молча.
  function reopenWithDraft() {
    renderFlow();
    typeScene(SCENE);
    click('Дальше');
    cleanup();
    return renderFlow();
  }

  it('черновик: при возврате сначала выбор, сцена видна; «Продолжить» — на том же шаге', () => {
    reopenWithDraft();
    expect(screen.getByText('Есть начатый разбор')).toBeTruthy();
    expect(screen.getByText(`«${SCENE}»`)).toBeTruthy();
    expect(screen.queryByText('Что внутри?')).toBeNull();
    click('Продолжить');
    expect(screen.getByText('Что внутри?')).toBeTruthy();
  });

  it('черновик: «Начать заново» стирает его и открывает пустой первый шаг', () => {
    reopenWithDraft();
    click('Начать заново');
    expect(
      (screen.getByLabelText('Что случилось?') as HTMLTextAreaElement).value,
    ).toBe('');
    cleanup();
    renderFlow();
    expect(screen.queryByText('Есть начатый разбор')).toBeNull();
  });

  it('черновик: «Закрыть» с экрана выбора закрывает поток и черновик не трогает', () => {
    const p = reopenWithDraft();
    click('Закрыть');
    expect(p.onClose).toHaveBeenCalled();
    cleanup();
    renderFlow();
    expect(screen.getByText('Есть начатый разбор')).toBeTruthy();
  });

  it('без черновика экрана выбора нет', () => {
    renderFlow();
    expect(screen.queryByText('Есть начатый разбор')).toBeNull();
    expect(screen.getByLabelText('Что случилось?')).toBeTruthy();
  });
});

/** Сцена → «Страшно, тревожно» → «Свернуть разговор» → «Чего не хватило?». */
function driveToNeed() {
  typeScene(SCENE);
  click('Дальше');
  click('Страшно, тревожно');
  click('Дальше');
  click('Свернуть разговор');
  click('Дальше');
}

describe('CaseFlowScreen — «Чего не хватило?» и мост в трекер', () => {
  it('шаг после порывов; «Дальше» закрыта до выбора, повторный тап снимает выбор', () => {
    renderFlow();
    driveToNeed();
    expect(screen.getByText('Чего не хватило?', { selector: 'h1' })).toBeTruthy();
    expect(screen.getByText('Что случилось · 4 из 4')).toBeTruthy();
    const next = () => screen.getByText('Дальше') as HTMLButtonElement;
    expect(next().disabled).toBe(true);
    click('Автономия');
    expect(next().disabled).toBe(false);
    click('Автономия');
    expect(next().disabled).toBe(true);
  });

  it('«Назад» у кнопки шага: на первом шаге её нет, дальше возвращает с сохранённым ответом', () => {
    renderFlow();
    const stepBack = () => screen.getAllByRole('button', { name: 'Назад' }).at(-1)!;
    expect(screen.getAllByRole('button', { name: 'Назад' })).toHaveLength(1);
    driveToNeed();
    expect(screen.getByRole('progressbar', { name: 'Шаг разбора' }).getAttribute('aria-valuenow')).toBe('4');
    fireEvent.click(stepBack());
    expect(screen.getByText('Что случилось · 3 из 4')).toBeTruthy();
    expect((screen.getByText('Дальше') as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(stepBack());
    expect(screen.getByText('Что случилось · 2 из 4')).toBeTruthy();
  });

  it('выбранная потребность уходит в запись как actualNeed', async () => {
    const p = renderFlow();
    driveToNeed();
    click('Спонтанность');
    click('Дальше');
    expect(screen.getByText('Спонтанности')).toBeTruthy();
    click('Показать на карте');
    await vi.waitFor(() => expect(p.onOpenMap).toHaveBeenCalled());
    expect(p.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ actualNeed: 'Спонтанность' }),
    );
  });

  it('«Не пойму — дальше»: запись без actualNeed и без моста в трекер', async () => {
    const p = renderFlow({ onOpenTracker: vi.fn() });
    driveToNeed();
    click('Не пойму — дальше');
    expect(screen.queryByText('Чего не хватило')).toBeNull();
    expect(screen.queryByText(/в трекере:/)).toBeNull();
    click('Показать на карте');
    await vi.waitFor(() => expect(p.onOpenMap).toHaveBeenCalled());
    expect(vi.mocked(p.onSave).mock.calls[0][0].actualNeed).toBeUndefined();
  });

  it('мост «в трекере» на итоге сохраняет разбор, зовёт onOpenTracker и шлёт событие', async () => {
    const p = renderFlow({ onOpenTracker: vi.fn() });
    driveToNeed();
    click('Привязанность');
    click('Дальше');
    expect(screen.getByText('Разбор при этом сохранится.')).toBeTruthy();
    click('Отметь в трекере: Привязанность');
    await vi.waitFor(() => expect(p.onOpenTracker).toHaveBeenCalledWith('attachment'));
    expect(p.onSave).toHaveBeenCalledTimes(1);
    expect(p.onOpenMap).not.toHaveBeenCalled();
    expect(trackEvent).toHaveBeenCalledWith('case_need_tracker', { needId: 'attachment' });
  });
});

describe('CaseFlowScreen — ровный день', () => {
  it('«Спокойно, хорошо» ведёт на «Ровный день — тоже запись»; «Записать так» пишет Здорового Взрослого', async () => {
    const p = renderFlow();
    typeScene('Тихий вечер');
    click('Дальше');
    click('Спокойно, хорошо');
    expect(screen.getByText('Ровный день — тоже запись')).toBeTruthy();
    click('Записать так');
    await screen.findByText('Записано');
    expect(p.onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        modeId: 'healthy_adult',
        situation: 'Тихий вечер',
        fromCase: true,
      }),
    );
    expect(p.onSaveCard).not.toHaveBeenCalled();
    expect(
      screen.getByRole('heading', { name: 'Здоровый Взрослый' }),
    ).toBeTruthy();
    // Итог ровного дня — ровные полоски его шага, а не лента с петлёй «что задело» (ревью g2 r2).
    expect(document.querySelector('.pa-done-scene .cq-steady-done')).not.toBeNull();
    expect(document.querySelector('.pa-done-scene svg.scn')).toBeNull();
  });

  it('«Назад» с «ровного дня» возвращает к воротам', () => {
    renderFlow();
    typeScene('Тихий вечер');
    click('Дальше');
    click('Спокойно, хорошо');
    click('Назад');
    expect(screen.getByText('Что внутри?')).toBeTruthy();
    expect((screen.getByText('Дальше') as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});

describeCrisisField('webapp/src/components/caseFlow/CaseSceneStep.tsx', {
  label: 'сцена',
  open: () => renderFlow(),
  enter: typeScene,
});
// «Своё» на шагах тела и импульса — поле CaseChipGrid, детекция в useCaseQuickFlow.
const enterOwn = (placeholder: string) => (text: string) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value: text } });
const toFeel = () => {
  renderFlow();
  typeScene(SCENE);
  click('Дальше');
  click('Страшно, тревожно');
};
describeCrisisField('webapp/src/components/caseFlow/CaseChipGrid.tsx', {
  label: '«своё» в теле',
  open: toFeel,
  enter: enterOwn('Например: сжало в груди'),
});
describeCrisisField('webapp/src/components/caseFlow/CaseChipGrid.tsx', {
  label: '«свой» импульс',
  open: () => {
    toFeel();
    click('Дальше');
  },
  enter: enterOwn('Например: хотелось всё бросить'),
});

describe('CaseFlowScreen — кризис и «Тяжело прямо сейчас» (правило №7)', () => {
  it('кризисная сцена не показывает «Вернуться к разбору»', () => {
    renderFlow();
    typeScene('хочу умереть');
    expect(screen.queryByText('Вернуться к разбору')).toBeNull();
  });

  // docs/open/frontend-ux.md: флаг crisis получали все шаги, кроме итога —
  // после сохранения кризисной сцены карточки на «Записано» не было вовсе.
  it('мост в трекер с кризисным текстом: сохраняет и остаётся на «Записано» с карточкой', async () => {
    const p = renderFlow({ onOpenTracker: vi.fn() });
    typeScene('хочу умереть');
    click('Дальше');
    click('Страшно, тревожно');
    click('Дальше');
    click('Свернуть разговор');
    click('Дальше');
    click('Привязанность');
    click('Дальше');
    click('Отметь в трекере: Привязанность');
    await screen.findByText('Записано');
    expect(p.onOpenTracker).not.toHaveBeenCalled();
    expect(screen.getByText(CRISIS_HOTLINES[0].display)).toBeTruthy();
  });

  it('кризисная сцена: карточка на итоге и на «Записано», на карту сами не уводим', async () => {
    const p = renderFlow();
    typeScene('хочу умереть');
    click('Дальше');
    click('Страшно, тревожно');
    click('Дальше');
    click('Свернуть разговор');
    click('Дальше');
    click('Не пойму — дальше');
    expect(screen.getByText(CRISIS_HOTLINES[0].display)).toBeTruthy();
    expect(screen.queryByText(HARD_NOW)).toBeNull();
    click('Показать на карте');
    await screen.findByText('Записано');
    expect(p.onOpenMap).not.toHaveBeenCalled();
    expect(screen.getByText(CRISIS_HOTLINES[0].display)).toBeTruthy();
    expect(screen.getByText(CRISIS_HOTLINES[1].display)).toBeTruthy();
    expect(screen.getByText(HARD_NOW)).toBeTruthy();
    click('Посмотреть на «Моей карте»');
    expect(p.onOpenMap).toHaveBeenCalledTimes(1);
  });

  it('без кризисного текста на экране «Записано» карточки нет, «Тяжело прямо сейчас» открывает её', async () => {
    renderFlow();
    typeScene('Тихий вечер');
    click('Дальше');
    click('Спокойно, хорошо');
    click('Записать так');
    await screen.findByText('Записано');
    expect(screen.queryByText(CRISIS_HOTLINE_DISPLAY)).toBeNull();
    click(HARD_NOW);
    expect(screen.getByText(CRISIS_HOTLINE_DISPLAY)).toBeTruthy();
  });

  it('строка «Тяжело прямо сейчас» есть на всех шагах вопросов, тап открывает поддержку на месте и не закрывает поток', () => {
    const p = renderFlow();
    const steps = [
      () => {},
      () => {
        typeScene(SCENE);
        click('Дальше');
      },
      () => {
        click('Страшно, тревожно');
        click('Дальше');
      },
      () => {
        click('Свернуть разговор');
        click('Дальше');
      },
    ];
    for (const next of steps) {
      next();
      expect(screen.getByText(HARD_NOW)).toBeTruthy();
    }
    click(HARD_NOW);
    expect(screen.getByText(CRISIS_HOTLINE_DISPLAY)).toBeTruthy();
    expect(p.onClose).not.toHaveBeenCalled();
    click('Вернуться к разбору');
    expect(screen.queryByText(CRISIS_HOTLINE_DISPLAY)).toBeNull();
    // на итоге вместо строки — «Мне нужен человек»
    click('Не пойму — дальше');
    expect(screen.queryByText(HARD_NOW)).toBeNull();
    expect(screen.getByRole('button', { name: 'Мне нужен человек' })).toBeTruthy();
  });
});

describe('CaseFlowScreen — требует Router (useHistorySheet)', () => {
  it('падает без MemoryRouter', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<CaseFlowScreen {...props()} />)).toThrow();
    spy.mockRestore();
  });
});

describe('CaseFlowScreen — кто увидит запись и повтор', () => {
  const SEEN = /Записи видит и твой терапевт/;
  const connected = () => getTherapyRelation.mockResolvedValue({ role: 'client' });

  it('терапевт подключён — строка стоит на итоге до сохранения', async () => {
    connected();
    const p = renderFlow();
    driveToResult();
    expect(await screen.findByText(SEEN)).toBeTruthy();
    expect(p.onSave).not.toHaveBeenCalled();
  });

  it('терапевт подключён — строка стоит и на «ровном дне», до «Записать так»', async () => {
    connected();
    renderFlow();
    typeScene(SCENE);
    click('Дальше');
    click('Спокойно, хорошо');
    expect(await screen.findByText(SEEN)).toBeTruthy();
    expect(screen.getByText('Записать так')).toBeTruthy();
  });

  it('без терапевта строки о нём нет', async () => {
    renderFlow();
    driveToResult();
    await vi.waitFor(() => expect(getTherapyRelation).toHaveBeenCalled());
    expect(screen.queryByText(SEEN)).toBeNull();
  });

  it('режим уже встречался — итог говорит, какой это раз за две недели', async () => {
    getModeDiary.mockResolvedValue([{ modeId: 'avoidant_protector', createdAt: new Date().toISOString() }]);
    renderFlow();
    await vi.waitFor(() => expect(getModeDiary).toHaveBeenCalled());
    driveToResult();
    expect(await screen.findByText(byPlainText('Уже 2-й раз за две недели'))).toBeTruthy();
  });
});
