import { describe, expect, it } from 'vitest';
import { planNeed, planWho } from './planView';

const part = (modeId: string, name: string) =>
  ({ modeId, name, count: 3, kind: 'part' }) as never;

describe('planView — строки плана из карты', () => {
  it('называет часть коротко и тем, что она делает; своё имя не трогает', () => {
    expect(
      planWho(part('detached_self_soother', 'Отстранённый Самоутешитель')),
    ).toBe('Самоутешитель: отвлекает от чувств');
    expect(planWho(part('detached_self_soother', 'Тихоня'))).toBe(
      'Тихоня: отвлекает от чувств',
    );
    expect(planWho(null)).toBeNull();
  });

  it('потребность — с большой буквы, неназванная — пусто', () => {
    expect(planNeed('attachment')).toBe('Привязанности');
    expect(planNeed(null)).toBeNull();
  });
});
