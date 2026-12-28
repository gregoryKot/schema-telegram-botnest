import { describe, it, expect } from 'vitest';
import {
  MODE_PLAIN_WORDS,
  PUNITIVE_MODE_ID,
  modePlainPart,
} from './modePlainWords';
import { MODE_GROUPS } from '../schemaTherapy/schemaTherapyData';

const IDS = MODE_GROUPS.flatMap((g) => g.items.map((m) => m.id));

describe('modePlainWords', () => {
  it('у каждого режима есть фраза, лишних нет (итог разбора не остаётся без слов)', () => {
    expect(Object.keys(MODE_PLAIN_WORDS).sort()).toEqual([...IDS].sort());
    expect(IDS).toContain(PUNITIVE_MODE_ID);
  });

  it('порыв «в телефон» уточняет только Самоутешителя', () => {
    expect(modePlainPart('detached_self_soother', ['impulse_phone'])).toBe(
      'часть, которая уводит в телефон',
    );
    expect(modePlainPart('detached_self_soother', [])).toBe(
      'часть, которая отвлекает от чувств',
    );
    expect(modePlainPart('punitive_critic', ['impulse_phone'])).toBe(
      'часть, которая ругает и стыдит',
    );
  });

  it('незнакомый режим — пустая строка', () => {
    expect(modePlainPart('gone_mode')).toBe('');
  });
});
