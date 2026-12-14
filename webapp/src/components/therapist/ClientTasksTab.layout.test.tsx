// @vitest-environment jsdom
// Раскладка строки задания у терапевта (b31, «Задания» офлайн-клиента на 390): строка была flex без переноса, название шло
// колонкой в букву, корзина и «Выполнено» уходили за край. Теперь строка — BlankRow: сетка со слотом действий, на узком
// экране действия встают под текст. jsdom раскладку не считает — сверяем порядок детей и правила therapist-blank.css;
// живая геометрия 320/390 — e2e-browser/therapy-smoke.spec.ts («терапевт, «Задания» на 320/390»).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render as rtlRender, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientTasksTab } from './ClientTasksTab';
import { readCss } from '../../styles/cssRules.test-helpers';
import { makeClient, makeClientDetail } from './clientDetail.test-helpers';
const render = (ui: Parameters<typeof rtlRender>[0]) => rtlRender(ui, { wrapper: MemoryRouter }); // вкладки пишут объект в адрес (clientObjectParam)

afterEach(cleanup);

const LONG = 'Каждый вечер перед сном записывать три ситуации, в которых включался Требовательный Критик';
const task = (id: number, over: Record<string, unknown> = {}) => ({
  id, userId: -5, assignedBy: 2, type: 'custom', text: LONG, targetDays: null, needId: null,
  dueDate: '2026-11-10', done: null, completedAt: null, createdAt: '2026-10-01T10:00:00Z', ...over,
});

function rows() {
  const detail = makeClientDetail({ clientTasks: [task(1), task(2, { done: true, completedAt: '2026-11-05T10:00:00Z' })], selectedClient: makeClient({ telegramId: -5, urlCode: 'nnnnnnnf', offline: true }) });
  const { container } = render(<ClientTasksTab detail={detail} onAssign={vi.fn()} />);
  return [...container.querySelectorAll('.tcp-rows > .tcp-row')];
}

describe('строка задания терапевта: раскладка', () => {
  it('дети строки — знак, название, срок справа, слот действий', () => {
    for (const row of rows()) {
      expect([...row.children].map((c) => c.className.split(' ')[0])).toEqual(['tcp-row-lead', '', 'tcp-row-r', 'tcp-row-acts']);
      expect(row.querySelector('b')?.textContent).toBe(LONG);
      expect(row.querySelector('b button')).toBeNull(); // кнопки — только в слоте действий
    }
  });

  it('действия — в слоте: «Отметить выполненным» (офлайн-клиент) и меню «···»; у выполненного — одно меню', () => {
    const [open, done] = rows();
    const acts = (r: Element) => [...r.querySelector('.tcp-row-acts')!.children].map((b) => b.textContent);
    expect(acts(open)).toEqual(['Отметить выполненным', '···']);
    expect(acts(done)).toEqual(['···']);
    expect(done.classList.contains('is-done')).toBe(true);
  });

  it('узкий экран: срок слева и действия справа — одной строкой под названием, на всю ширину справа от знака', () => {
    const narrow = readCss('therapist-blank.css').filter((r) => /max-width: 767px/.test(r.media));
    const body = (sel: string) => narrow.find((r) => r.selectors.includes(sel))?.body;
    expect(body('.tcp-row--acts')).toMatch(/grid-template-columns:\s*auto minmax\(0, 1fr\) auto/);
    expect(body('.tcp-row--acts > :nth-child(2)')).toMatch(/grid-column:\s*2 \/ -1/);
    expect(body('.tcp-row--acts > .tcp-row-acts')).toMatch(/grid-column:\s*3/);
  });
});
