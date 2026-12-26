import { describe, it, expect } from 'vitest';
import type { PlanItem } from '../plan/planItem';
import {
  fillSession,
  type SessionFillInput,
  type SessionPick,
} from './fillSession';
import { pathTemplate } from './templates';

const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1,
  rubric: 'custom',
  text: 'пункт',
  status: 'planned',
  position: 0,
  sourceAddress: null,
  source: null,
  taskId: null,
  phaseId: 5,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...over,
});
const tpl = pathTemplate((t) => t, 'general')!.phases[0];
const input = (items: PlanItem[]): SessionFillInput => ({
  phaseId: 5,
  tpl,
  items,
  titleOf: (a) => a.split('/')[0].replace('technique:', ''),
});
const label = (p: SessionPick) =>
  p.kind === 'item' ? p.item.text : p.seed.text;

describe('fillSession', () => {
  it('пустой план: первые дела шаблона по порядку', () => {
    expect(fillSession(input([])).map(label)).toEqual([
      'История жизни и запрос',
      'Опросник схем',
    ]);
  });

  it('сначала намеченные пункты фазы, потом дела шаблона; чужая фаза и не «намечено» не берутся', () => {
    const items = [
      item({ id: 1, text: 'Мой' }),
      item({ id: 2, text: 'Чужая фаза', phaseId: 6 }),
      item({ id: 3, text: 'Отложенный', status: 'postponed' }),
    ];
    expect(fillSession(input(items), 3).map(label)).toEqual([
      'Мой',
      'История жизни и запрос',
      'Опросник схем',
    ]);
  });

  it('что уже в плане (по тексту или статье), заново не предлагается', () => {
    const items = [
      item({ id: 1, text: 'Опросник схем', status: 'done' }),
      item({ id: 2, text: 'История жизни и запрос', status: 'active' }),
      item({
        id: 3,
        text: 'Своими словами',
        status: 'done',
        sourceAddress: 'technique:mode_map/steps',
      }),
    ];
    expect(fillSession(input(items), 3).map(label)).toEqual([
      'diagnostic_imagery',
    ]);
  });

  it('«×»: только что убранный не возвращается, давно тронутый идёт раньше', () => {
    const items = [
      item({ id: 1, text: 'Убранный', updatedAt: '2026-12-03T00:00:00.000Z' }),
      item({ id: 2, text: 'Старый' }),
      item({ id: 3, text: 'Недавний', updatedAt: '2026-12-02T00:00:00.000Z' }),
    ];
    expect(fillSession(input(items), 3, 1).map(label).slice(0, 2)).toEqual([
      'Старый',
      'Недавний',
    ]);
  });

  it('своя фаза без пунктов — предлагать нечего', () => {
    expect(fillSession({ ...input([]), tpl: null })).toEqual([]);
  });
});
