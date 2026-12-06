import { describe, expect, it } from 'vitest';
import { conceptClientName, modeAliasNote, recordParts, recordSheetLabel } from './conceptClientName';

const tab = (name: string | null) => recordParts(name)[0].label;

describe('conceptClientName', () => {
  it('с именем — имя в именительном падеже; псевдоним терапевта важнее имени', () => {
    const name = conceptClientName({ clientAlias: 'Аня', name: 'Анна', telegramId: 1 as never });
    expect(name).toBe('Аня');
    expect(tab('Анна')).toBe('Анна');
    expect(recordSheetLabel('schema', 'Анна')).toBe('Схема · Анна');
    expect(recordSheetLabel('mode', 'Jean-Luc')).toBe('Режим · Jean-Luc');
    expect(modeAliasNote('Анна')).toBe('так режим называет Анна');
  });

  it('без имени — нейтрально, без «клиента»', () => {
    expect(conceptClientName({ name: '  ', telegramId: 2 as never })).toBeNull();
    expect(conceptClientName(null)).toBeNull();
    const all = [tab(null), recordSheetLabel('schema', null), recordSheetLabel('mode', null), modeAliasNote(null)];
    expect(all).toEqual(['В карточке', 'Схема · в карточке', 'Режим · в карточке', 'своё название режима']);
    all.forEach((s) => expect(s).not.toMatch(/клиент/i));
  });
});
