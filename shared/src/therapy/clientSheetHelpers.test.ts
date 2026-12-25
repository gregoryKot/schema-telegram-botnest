// Хелперы карточки клиента жили копией в webapp и мини-аппе (правило №3),
// сведены в shared. Тест держит склеенную логику: формат «день недели, число месяц · время».
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import {
  isVirtualClient,
  isActiveToday,
  nextSessionLabel,
  indexColor,
  CONCEPT_FIELDS,
} from './clientSheetHelpers';
import { forEachTimeZone } from '../utils/timeZone.test-helpers';

describe('nextSessionLabel', () => {
  // Год показывается, если он не текущий: часы закреплены за 2026 годом.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-26T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('дата без времени — «день недели, число месяц»', () => {
    // 2026-01-15 — четверг
    expect(nextSessionLabel('2026-01-15')).toBe('Чт, 15 янв');
  });

  it('дата со временем добавляет « · HH:MM»', () => {
    expect(nextSessionLabel('2026-01-15T18:30')).toBe('Чт, 15 янв · 18:30');
  });

  it('день недели тот же в любой зоне машины', () => {
    forEachTimeZone((tz) => {
      expect(nextSessionLabel('2026-01-15'), tz).toBe('Чт, 15 янв');
      expect(nextSessionLabel('2026-01-15T18:30'), tz).toBe(
        'Чт, 15 янв · 18:30',
      );
    });
  });

  it('нечитаемая дата — пусто, а не «undefined, NaN»', () => {
    expect(nextSessionLabel('мусор')).toBe('');
  });

  // QA 2026-10-26: сессия 2027-10-26 — «Вт, 26 окт · 10:00» при сегодняшнем
  // 26 окт 2026; «26 май» вместо «26 мая»; секунды из базы — «10:00:00».
  it('другой год — с годом; май — «мая»; время без секунд', () => {
    expect(nextSessionLabel('2027-10-26T10:00')).toBe(
      'Вт, 26 окт 2027 · 10:00',
    );
    expect(nextSessionLabel('2026-05-26')).toBe('Вт, 26 мая');
    expect(nextSessionLabel('2026-10-27T10:00:00')).toBe('Вт, 27 окт · 10:00');
  });
});

// QA 2026-10-26: «сегодня клиента» знает только сервер (его зона).
describe('isActiveToday', () => {
  it('только daysSinceActive === 0', () => {
    expect(isActiveToday({ daysSinceActive: 0 })).toBe(true);
    expect(isActiveToday({ daysSinceActive: 1 })).toBe(false);
    expect(isActiveToday({ daysSinceActive: null })).toBe(false);
    expect(isActiveToday({})).toBe(false); // старый кэш без поля
  });
});

// Сведение 2026-08: раньше indexColor жил в двух версиях (webapp: --c-* и
// порог 5; мини-апп: accent-* и порог 4) — карточка и спарклайн рядом
// красились по-разному. Канон — accent-версия, пороги 7/4.
describe('indexColor', () => {
  it('высокий индекс (≥7) — зелёный акцент (токен, не литерал)', () => {
    expect(indexColor(7)).toBe('var(--accent-green)');
    expect(indexColor(10)).toBe('var(--accent-green)');
  });
  it('средний (4–6.9) — жёлтый акцент', () => {
    expect(indexColor(4)).toBe('var(--accent-yellow)');
    expect(indexColor(6.9)).toBe('var(--accent-yellow)');
  });
  it('низкий (<4) — красный акцент', () => {
    expect(indexColor(3.9)).toBe('var(--accent-red)');
    expect(indexColor(0)).toBe('var(--accent-red)');
  });
});

describe('CONCEPT_FIELDS', () => {
  it('содержит goals — поле терялось в webapp до сведения', () => {
    expect(CONCEPT_FIELDS.map((f) => f.key)).toContain('goals');
  });
  it('ключи уникальны', () => {
    const keys = CONCEPT_FIELDS.map((f) => f.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('isVirtualClient', () => {
  it('offline: true — офлайн-клиент', () => {
    expect(isVirtualClient({ offline: true })).toBe(true);
  });

  it('клиент из приложения и старый кэш без признака — не офлайн', () => {
    expect(isVirtualClient({ offline: false })).toBe(false);
    expect(isVirtualClient({})).toBe(false);
  });

  it('name не участвует: у офлайн-клиента оно непустое', () => {
    expect(
      isVirtualClient({ offline: true, name: 'Борис' } as { offline: boolean }),
    ).toBe(true);
  });
});
