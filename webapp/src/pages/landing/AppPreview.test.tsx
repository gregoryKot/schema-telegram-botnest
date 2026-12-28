// @vitest-environment jsdom
// Мокап на лендинге не обещает того, чего приложение не делает, и показывает все пять потребностей.
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { AppPreview } from './AppPreview';

afterEach(cleanup);

describe('AppPreview', () => {
  it('нет обещания «стало реже»: такого сравнения приложение не строит', () => {
    const { container } = render(<AppPreview />);
    expect(container.textContent).not.toMatch(/реже|месяц назад|тише/);
  });

  it('потребностей пять, как сказано в подписи', () => {
    const { container } = render(<AppPreview />);
    expect(container.querySelectorAll('.pl2-need')).toHaveLength(5);
  });
});
