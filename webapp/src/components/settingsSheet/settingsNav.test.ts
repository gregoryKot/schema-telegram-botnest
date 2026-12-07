import { describe, it, expect } from 'vitest';
import { settingsNav, sectionLook } from './settingsNav';

const labels = (o: Parameters<typeof settingsNav>[0]) => settingsNav(o).map((n) => n.label);

describe('settingsNav — порядок листов настроек', () => {
  it('клиент: «Профиль» первым, «Специалист» после «Поделиться», «Данные» последними', () => {
    expect(labels({ therapist: false, modeSwitch: false, homeIcon: true })).toEqual([
      'Профиль', 'Уведомления', 'Оформление', 'Мой терапевт', 'Партнёр', 'Поделиться', 'Стать специалистом', 'О приложении', 'Данные',
    ]);
  });
  it('терапевт: «Кабинет» первым и ведущим листом, «Моего терапевта» и заявки нет', () => {
    const items = settingsNav({ therapist: true, modeSwitch: true, homeIcon: false });
    expect(items.map((n) => n.label)).toEqual(['Кабинет', 'Профиль', 'Уведомления', 'Оформление', 'Партнёр', 'Поделиться', 'О приложении', 'Данные']);
    expect(items.filter((n) => n.lead).map((n) => n.id)).toEqual(['s-cabinet']);
  });
  it('части листов: режим и значок — только когда есть; id уникальны во всём реестре', () => {
    const ids = (o: Parameters<typeof settingsNav>[0]) => settingsNav(o).flatMap((n) => [n.id, ...(n.parts ?? []).map((p) => p.id)]);
    expect(ids({ therapist: true, modeSwitch: false, homeIcon: false })).not.toContain('s-mode');
    expect(ids({ therapist: true, modeSwitch: false, homeIcon: false })).not.toContain('s-home');
    expect(ids({ therapist: true, modeSwitch: true, homeIcon: true })).toEqual(expect.arrayContaining(['s-mode', 's-home', 's-name', 's-address']));
    const all = ids({ therapist: true, modeSwitch: true, homeIcon: true });
    expect(new Set(all).size).toBe(all.length);
  });
  it('у каждого листа свой знак и оттенок; sectionLook находит лист и клиента, и терапевта', () => {
    for (const n of settingsNav({ therapist: false, modeSwitch: false, homeIcon: true })) expect(sectionLook(n.id)).toMatchObject({ hue: n.hue, sign: n.sign });
    expect(sectionLook('s-cabinet')?.lead).toBe(true);
    expect(sectionLook('s-nope')).toBeUndefined();
  });
});
