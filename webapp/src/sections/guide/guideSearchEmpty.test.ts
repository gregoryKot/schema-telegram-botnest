import { describe, expect, it } from 'vitest';
import { emptySearchText } from './guideSearchEmpty';

const tr = (ty: string) => ty;

describe('emptySearchText', () => {
  it.each(['режим', 'а', 'как работать со схемой'])('служебный запрос «%s» — просьба уточнить', (q) => {
    expect(emptySearchText(q, tr)).toContain('Слишком общий запрос');
  });

  it.each(['щщщщ', '🦊', '王秀英'])('«%s» — ничего не нашлось', (q) => {
    expect(emptySearchText(q, tr)).toBe('Ничего не нашлось');
  });
});
