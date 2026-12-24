// Покрываем: CASE_IMPULSES дословно с «Своё…» последним чипом; каждый
// modeId в IMPULSE_SECOND_DOOR реально существует в реестре режимов
// (правило №4 CLAUDE.md — денормализованное соответствие проверяется
// тестом-сверкой).
import { describe, it, expect } from 'vitest';
import {
  CASE_IMPULSES,
  IMPULSE_SECOND_DOOR,
} from './caseImpulses';
import { ALL_TEST_MODE_IDS, findTestGroupByModeId } from '../mode/modeTest';


describe('CASE_IMPULSES', () => {
  it('восемь чипов, последний — «Своё…» с id impulse_own', () => {
    expect(CASE_IMPULSES.length).toBe(8);
    expect(CASE_IMPULSES[CASE_IMPULSES.length - 1]).toEqual({
      id: 'impulse_own',
      label: 'Своё…',
    });
  });

  it('id уникальны, label непустые', () => {
    expect(new Set(CASE_IMPULSES.map((c) => c.id)).size).toBe(
      CASE_IMPULSES.length,
    );
    for (const chip of CASE_IMPULSES) {
      expect(chip.label.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('IMPULSE_SECOND_DOOR — сверка с реестром режимов', () => {
  const entries = Object.entries(IMPULSE_SECOND_DOOR);

  it('шесть маппингов (не у каждого чипа есть вторая дверь)', () => {
    expect(entries.length).toBe(6);
  });

  it.each(entries)(
    '%s → %s: modeId существует в MODE_TEST_GROUPS',
    (_chipId, modeId) => {
      expect(ALL_TEST_MODE_IDS).toContain(modeId);
      expect(findTestGroupByModeId(modeId)).toBeTruthy();
    },
  );

  // Раскладка совпадает с тестом режимов: «Соглашаюсь, хотя внутри против» — Послушный
  // Капитулянт; «Отложить» двузначно (Недисциплинированный Ребёнок или Избегающий Защитник).
  it('«Согласиться…» — Послушный Капитулянт, «Отложить…» без двери', () => {
    expect(IMPULSE_SECOND_DOOR.impulse_agree).toBe('compliant_surrenderer');
    expect(IMPULSE_SECOND_DOOR).not.toHaveProperty('impulse_postpone');
  });

  it('ключи — реальные id из CASE_IMPULSES', () => {
    const impulseIds = new Set(CASE_IMPULSES.map((c) => c.id));
    for (const chipId of Object.keys(IMPULSE_SECOND_DOOR)) {
      expect(impulseIds.has(chipId)).toBe(true);
    }
  });
});
