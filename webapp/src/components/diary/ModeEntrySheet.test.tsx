// @vitest-environment jsdom
// Кризисная детекция в дневнике режимов (CLAUDE.md, правило №7).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ModeEntrySheet } from './ModeEntrySheet';
import { describeCrisisField } from '../../test-support/crisisCardHarness';
import { stickyAncestorsOf, stickyClasses } from '../../test-support/stickyAncestors';
import { allCssRules, indexCssRules } from '../../styles/cssRules.test-helpers';
import { healthyAdultHint } from '../../../../shared/src/mode/healthyAdultHints';
import { buildModeDiarySteps } from '../../../../shared/src/mode/modeDiarySteps';

vi.mock('../../api', () => ({
  api: { trackEvent: vi.fn() },
}));

function renderSheetOnFormStep() {
  const utils = render(
    <MemoryRouter>
      <ModeEntrySheet onClose={vi.fn()} onSave={vi.fn().mockResolvedValue(undefined)} />
    </MemoryRouter>,
  );
  // Шаг 1 теперь test-first: список режимов свёрнут. Раскрываем его и
  // выбираем любой режим, чтобы попасть на форму с полями.
  fireEvent.click(screen.getByText('Знаю режим – выбрать из списка'));
  fireEvent.click(screen.getByText('Уязвимый Ребёнок'));
  return utils;
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

const STEPS = buildModeDiarySteps((ty: string) => ty);

// Шаг мастера по номеру — через деление прогресса «Шаг N».
function openStep(idx: number) {
  renderSheetOnFormStep();
  fireEvent.click(screen.getAllByRole('button', { name: /^Шаг \d+$/ })[idx]);
}

// Каждый шаг — из того же массива, что рисует мастер: шаг, выпавший из детекции, краснеет здесь.
// Поле ищется по вопросу шага: сломанный переход не уведёт ввод в чужое поле.
STEPS.forEach((step, i) =>
  describeCrisisField('webapp/src/components/diary/ModeEntryForm.tsx', {
    label: `шаг ${i + 1} «${step.title}»`,
    open: () => openStep(i),
    enter: (text) => fireEvent.change(screen.getByLabelText(step.title), { target: { value: text } }),
  }),
);

// Последний шаг — ответ Здорового Взрослого, своё поле и своё состояние.
describeCrisisField('webapp/src/components/diary/ModeEntryForm.tsx', {
  label: 'ответ Здорового Взрослого',
  open: () => openStep(STEPS.length),
  enter: (text) => fireEvent.change(screen.getByPlaceholderText('Напиши своими словами…'), { target: { value: text } }),
});

// В7 дизайн-аудита 2026-08: поле связано с видимым вопросом (aria-labelledby),
// не только с исчезающим при вводе placeholder.
describe('ModeEntrySheet — поле связано с вопросом (В7)', () => {
  it('textarea доступно по видимому вопросу шага', () => {
    renderSheetOnFormStep();
    const byLabel = screen.getByLabelText('Что произошло?');
    const byPlaceholder = screen.getByPlaceholderText('Например: позвонил папа, начал расспрашивать про работу — и я чувствую, что «выключаюсь».');
    expect(byLabel).toBe(byPlaceholder);
  });
});

// QA 2026-11, М5: пример Здорового Взрослого показывался в двойных кавычках
// ««Мне сейчас больно…»» — экран добавлял свои «» к тексту карточки.
describe('ModeEntrySheet — пример Здорового Взрослого', () => {
  it('одна пара кавычек: текст карточки как есть', () => {
    renderSheetOnFormStep();
    const ticks = screen.getAllByRole('button', { name: /^Шаг \d+$/ });
    fireEvent.click(ticks[ticks.length - 1]);
    const example = screen.getByText(/^«Мне сейчас больно/);
    expect(example.textContent).toBe(healthyAdultHint('vulnerable_child'));
    expect(example.textContent).not.toMatch(/««|»»/);
  });
});

// Ревью g3 r2: лист «Сравни с похожими» рисовался в колонке разворота (.pa-spread-side, sticky на
// ≥1024) и ложился под липкую шапку мастера — тап по «← Назад» в углу закрывал весь мастер.
// Лист — сиблинг экрана формы, без липких предков; его «Назад» закрывает только его.
describe('ModeEntrySheet — лист сравнения вне колонки разворота', () => {
  it('лист сравнения — не потомок экрана формы и без липких предков', () => {
    renderSheetOnFormStep();
    fireEvent.click(screen.getByText('Сомневаешься? Сравни с похожими'));
    const sheet = screen.getByText('сейчас выбран').closest('.ex-screen')!;
    expect(sheet).toBeTruthy();
    expect(stickyAncestorsOf(sheet, stickyClasses([...indexCssRules(), ...allCssRules()]))).toEqual([]);
    expect(sheet.closest('.ex2-screen')).toBeNull();
    // Позже экрана формы в DOM — при равном z-index лежит выше него.
    const form = document.querySelector('.ex2-screen')!;
    expect(form.compareDocumentPosition(sheet) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('«Назад» листа сравнения закрывает только его — форма режима остаётся', () => {
    renderSheetOnFormStep();
    fireEvent.click(screen.getByText('Сомневаешься? Сравни с похожими'));
    const sheet = screen.getByText('сейчас выбран').closest('.ex-screen') as HTMLElement;
    fireEvent.click(within(sheet).getByText('Назад'));
    expect(screen.queryByText('сейчас выбран')).toBeNull();
    expect(screen.getByLabelText('Что произошло?')).toBeTruthy();
  });
});

describe('ModeEntrySheet — шаг Здорового Взрослого', () => {
  it('с Карающим Критиком зовёт говорить себе, а не ему; с другими — этому режиму', () => {
    const last = () => {
      const ticks = screen.getAllByRole('button', { name: /^Шаг \d+$/ });
      fireEvent.click(ticks[ticks.length - 1]);
    };
    renderSheetOnFormStep();
    last();
    expect(screen.getByText(/твои слова этому режиму/)).toBeTruthy();
    cleanup();
    localStorage.clear();
    render(<MemoryRouter><ModeEntrySheet onClose={vi.fn()} onSave={vi.fn()} /></MemoryRouter>);
    fireEvent.click(screen.getByText('Знаю режим – выбрать из списка'));
    fireEvent.click(screen.getByText('Карающий Критик'));
    last();
    expect(screen.getByText(/слова себе, а не Критику/)).toBeTruthy();
    expect(screen.queryByText(/этому режиму/)).toBeNull();
  });
});
