// @vitest-environment jsdom
// ModeMapGuide — панель подсказок карты режимов (0% покрытия). Шаги/чекмарки
// вычисляются из фактического набора узлов на холсте — тестируем именно
// эту связку «узлы на холсте → отмеченный шаг», а не только рендер вёрстки.
// Никакого canvas здесь нет (это side-панель, не сам холст).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ModeMapGuide } from './ModeMapGuide';
import type { FlowNode } from './modeMapFlow';
import { AddressFormContext } from '../utils/addressForm';

afterEach(() => {
  cleanup();
});

function node(type: string, data: Record<string, unknown> = {}): FlowNode {
  return { id: `${type}-${Math.random()}`, type, position: { x: 0, y: 0 }, data: { label: type, ...data } };
}

// Панель открывается чипом: первый — шаги, второй — «Советы».
const chips = () => document.querySelectorAll<HTMLButtonElement>('.mm2-guide-chip');
function renderGuide(props: Partial<Parameters<typeof ModeMapGuide>[0]> = {}, pane: 'steps' | 'tips' | null = 'steps') {
  const r = render(<ModeMapGuide nodes={[]} kind="problem" onAdd={vi.fn()} onOpenNeed={vi.fn()} {...props} />);
  if (pane) fireEvent.click(chips()[pane === 'steps' ? 0 : 1]);
  return r;
}

describe('ModeMapGuide — шаги «problem»', () => {
  it('без узлов ни один шаг не отмечен галочкой', () => {
    renderGuide({ nodes: [] });
    expect(screen.getByText('1. Триггер')).toBeTruthy();
    expect(document.querySelector('.mm2-step-n.is-done')).toBeNull();
  });

  it('добавленный узел trigger отмечает соответствующий шаг ✓', () => {
    renderGuide({ nodes: [node('trigger')] });
    const btn = screen.getByText('1. Триггер').closest('button')!;
    expect(btn.querySelector('.mm2-step-n.is-done svg')).toBeTruthy(); // галочка — знаком, не глифом
  });

  it('клик по невыполненному шагу зовёт onAdd с узлом нужного типа', () => {
    const onAdd = vi.fn();
    renderGuide({ nodes: [], onAdd });
    fireEvent.click(screen.getByText('1. Триггер').closest('button')!);
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ type: 'trigger' }));
  });

  it('шаг «Потребность» кликабелен только когда уже есть Уязвимый Ребёнок', () => {
    const onOpenNeed = vi.fn();
    renderGuide({ nodes: [], onOpenNeed });
    const needBtn = screen.getByText('6. Потребность').closest('button') as HTMLButtonElement;
    expect(needBtn.disabled).toBe(true);
    fireEvent.click(needBtn);
    expect(onOpenNeed).not.toHaveBeenCalled();
  });

  it('с добавленным Уязвимым Ребёнком шаг «Потребность» становится кликабельным', () => {
    const onOpenNeed = vi.fn();
    renderGuide({ nodes: [node('child')], onOpenNeed });
    const needBtn = screen.getByText('6. Потребность').closest('button') as HTMLButtonElement;
    expect(needBtn.disabled).toBe(false);
    fireEvent.click(needBtn);
    expect(onOpenNeed).toHaveBeenCalled();
  });
});

describe('ModeMapGuide — шаги «couple» и «identity»', () => {
  it('kind=couple показывает шаги с пометкой партнёра А/Б', () => {
    renderGuide({ kind: 'couple' });
    expect(screen.getByText('Цикл-клэш пары')).toBeTruthy();
    expect(screen.getByText('1. Триггер')).toBeTruthy();
    expect(screen.getByText('5. Копинг Б → бьёт по А')).toBeTruthy();
  });

  it('kind=identity (старое значение) показывает группы режимов', () => {
    renderGuide({ kind: 'identity' as never });
    expect(screen.getByText('Группы режимов')).toBeTruthy();
    expect(screen.getByText('1. Детские режимы')).toBeTruthy();
  });

  it('«Концептуализация» и «Свободный холст»: группы режимов, но заголовок не называет их «Картой режимов» (#963)', () => {
    for (const kind of ['concept', 'free'] as const) {
      renderGuide({ kind });
      expect(screen.getByText('Группы режимов')).toBeTruthy();
      expect(screen.queryByText('Карта режимов')).toBeNull();
      expect(screen.getByText('1. Детские режимы')).toBeTruthy();
      cleanup();
    }
  });

  it('«Карта режимов» (personality) называется так и в подсказках', () => {
    renderGuide({ kind: 'personality' });
    expect(screen.getByText('Карта режимов')).toBeTruthy();
  });
});

describe('ModeMapGuide — контекстные алерты', () => {
  it('больше 12 узлов на карте — предупреждение «многовато режимов»', () => {
    const nodes = Array.from({ length: 13 }, () => node('trigger'));
    renderGuide({ nodes });
    const warn = screen.getByText(/Многовато режимов/).closest('.mm2-alert')!;
    expect(warn.querySelector('.pa-alert-sign.is-error')).toBeTruthy(); // предупреждение отличимо от подсказки
  });

  it('есть копинг без Уязвимого Ребёнка — подсказка искать боль под копингом', () => {
    renderGuide({ nodes: [node('coping')] });
    expect(screen.getByText(/За копингом обычно прячется боль/)).toBeTruthy();
  });

  it('на чистой карте (нет узлов) алертов нет вообще', () => {
    renderGuide({ nodes: [] });
    expect(screen.queryByText(/Многовато режимов/)).toBeNull();
    expect(screen.queryByText(/За копингом обычно прячется боль/)).toBeNull();
  });
});

describe('ModeMapGuide — чипы вместо постоянной панели', () => {
  it('сначала только два чипа: шаги с прогрессом и «Советы»; панели нет', () => {
    renderGuide({ kind: 'personality', nodes: [node('child')] }, null);
    expect([...chips()].map(c => c.textContent)).toEqual(['Карта режимов · 1 из 4', 'Советы']);
    expect(document.querySelector('.mm2-guide')).toBeNull();
  });

  it('чип «Советы» открывает 3 совета; тот же чип и «×» закрывают', () => {
    renderGuide({}, 'tips');
    expect(document.querySelectorAll('.mm2-tip-row')).toHaveLength(3);
    expect(screen.queryByText('1. Триггер')).toBeNull();
    fireEvent.click(chips()[1]);
    expect(document.querySelector('.mm2-guide')).toBeNull();
    fireEvent.click(chips()[1]);
    fireEvent.click(screen.getByLabelText('Закрыть'));
    expect(document.querySelector('.mm2-guide')).toBeNull();
  });

  it('кнопка «↻» перегенерирует советы без падений', () => {
    renderGuide({}, 'tips');
    expect(() => fireEvent.click(screen.getByLabelText('Другие советы'))).not.toThrow();
  });

  it('чип шагов переключает панель с советов на шаги', () => {
    renderGuide({}, 'tips');
    fireEvent.click(chips()[0]);
    expect(screen.getByText('1. Триггер')).toBeTruthy();
    expect(chips()[0].getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelectorAll('.mm2-tip-row')).toHaveLength(0);
  });
});

describe('ModeMapGuide — обращение ты/вы (правило CLAUDE.md, терапевт — тоже пользователь формы)', () => {
  it('форма «вы»: подсказка цикл-клэша, алерт и шаг «Потребность» звучат на «вы», без «ты»', () => {
    render(
      <AddressFormContext.Provider value={{ form: 'vy', setForm: vi.fn() }}>
        <ModeMapGuide
          nodes={[node('child'), node('coping')]}
          kind="problem"
          onAdd={vi.fn()}
          onOpenNeed={vi.fn()}
        />
      </AddressFormContext.Provider>,
    );
    fireEvent.click(chips()[0]);
    expect(screen.getByText('Назовите потребность ребёнка — именно она становится целью терапии.')).toBeTruthy();
    expect(screen.queryByText(/Назови потребность/)).toBeNull();
  });

  it('форма «ты» (по умолчанию): те же строки звучат на «ты»', () => {
    renderGuide({ nodes: [node('child'), node('coping')], kind: 'problem' });
    expect(screen.getByText('Назови потребность ребёнка — именно она становится целью терапии.')).toBeTruthy();
    expect(screen.queryByText(/Назовите потребность/)).toBeNull();
  });
});
