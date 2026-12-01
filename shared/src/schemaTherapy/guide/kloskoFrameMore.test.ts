import { describe, expect, it } from 'vitest';
import { kloskoSources, withKloskoMore } from './kloskoFrameMore';

describe('withKloskoMore', () => {
  const base = { more: ['a'], sources: '[Арнц, гл. 1]' };

  it('без добавки запись не меняется', () => {
    expect(withKloskoMore(base, undefined)).toBe(base);
  });

  it('дописывает пункты и главы по возрастанию без дублей', () => {
    const r = withKloskoMore(base, [
      'x [Янг-Клоско, гл. 5]',
      'y [Янг-Клоско, гл. 2]',
      'z [Янг-Клоско, гл. 5]',
    ]);
    expect(r.more).toEqual([
      'a',
      'x [Янг-Клоско, гл. 5]',
      'y [Янг-Клоско, гл. 2]',
      'z [Янг-Клоско, гл. 5]',
    ]);
    expect(r.sources).toBe('[Арнц, гл. 1], [Янг-Клоско, гл. 2, 5]');
  });

  it('kloskoSources собирает главы', () => {
    expect(kloskoSources(['[Янг-Клоско, гл. 17]', '[Янг-Клоско, гл. 3]'])).toBe(
      '[Янг-Клоско, гл. 3, 17]',
    );
  });
});
