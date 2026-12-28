import { describe, expect, it } from 'vitest';
import { join } from 'path';
import { bookValues } from '../../../../../scripts/style-book-vite.mjs';

describe('scripts/style-book-vite.mjs', () => {
  const values = bookValues(join(process.cwd(), '..'));

  it('роль текста: подпись с семейством и своим значением на телефоне', () => {
    expect(values['--type-page'].light).toMatch(/^700 [\d.]+rem Geologica$/);
    expect(values['--type-page'].phone).toMatch(/rem Geologica$/);
    expect(values['--type-text'].phone).toBeNull();
  });

  it('тёмное значение есть только там, где отличается от светлого', () => {
    expect(values['--bg'].dark).not.toBeNull();
    expect(values['--r-4'].dark).toBeNull();
  });
});
