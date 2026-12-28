import { describe, it, expect } from 'vitest';
import {
  MODE_DATIVE,
  MODE_PLAIN_WORDS,
  MODE_SHORT_NAMES,
  PUNITIVE_MODE_ID,
  modePlainPart,
} from './modePlainWords';
import { MODE_GROUPS } from '../schemaTherapy/schemaTherapyData';

const MODES = MODE_GROUPS.flatMap((g) => g.items);
const IDS = MODES.map((m) => m.id);

describe('modePlainWords', () => {
  it('у каждого режима есть фраза, лишних нет (итог разбора не остаётся без слов)', () => {
    expect(Object.keys(MODE_PLAIN_WORDS).sort()).toEqual([...IDS].sort());
    expect(IDS).toContain(PUNITIVE_MODE_ID);
  });

  it('дательный падеж есть у каждого режима и склоняет именно его имя', () => {
    expect(Object.keys(MODE_DATIVE).sort()).toEqual([...IDS].sort());
    for (const m of MODES) {
      const name = MODE_SHORT_NAMES[m.id] ?? m.name;
      const words = MODE_DATIVE[m.id].split(' ');
      expect(words).toHaveLength(name.split(' ').length);
      expect(words[0].slice(0, 4)).toBe(name.slice(0, 4));
    }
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
