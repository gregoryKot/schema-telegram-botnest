// Кусок текста вокруг совпадения в выдаче поиска (справочник, заметка «О клиенте» в ⌘K).
import { describe, it, expect } from 'vitest';
import { snippet, snippetAround } from './snippet';

const long =
  'Первое длинное вступление про совсем другое, затем идёт мысль про контрперенос терапевта, ' +
  'и после неё ещё одно длинное придаточное, которое в строку списка уже никак не помещается целиком.';

describe('snippet', () => {
  it('длинный абзац режется по границам слов, обрезанные края — с многоточием', () => {
    const cut = snippet(long, 'контрперенос');
    expect(cut.startsWith('…')).toBe(true);
    expect(cut.endsWith('…')).toBe(true);
    expect(cut).toContain('контрперенос терапевта');
    expect(long).toContain(cut.slice(1, -1));
    expect(cut.length).toBeLessThan(150);
  });

  it('короткий абзац — целиком', () => {
    expect(snippet('Гнев — сигнал.', 'гнев')).toBe('Гнев — сигнал.');
  });
});

describe('snippetAround', () => {
  it('совпадение в начале текста — без многоточия слева', () => {
    const cut = snippetAround(long, [0, 6]);
    expect(cut.startsWith('Первое')).toBe(true);
    expect(cut.endsWith('…')).toBe(true);
  });

  it('совпадение в конце текста — без многоточия справа', () => {
    const end = long.length;
    const cut = snippetAround(long, [end - 8, end]);
    expect(cut.startsWith('…')).toBe(true);
    expect(cut.endsWith('целиком.')).toBe(true);
  });
});
