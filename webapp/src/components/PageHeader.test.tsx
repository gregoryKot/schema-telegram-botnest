// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { PageHeader } from './PageHeader';

afterEach(cleanup);

describe('PageHeader', () => {
  it('одно имя страницы ролью ds-h1, действия — в ряду надписи, кнопка — в ряду имени', () => {
    const { container } = render(
      <PageHeader eyebrow="Дневники" title="Записи" actions={<a href="#x">Настроить</a>} main={<button>Записать</button>} />,
    );
    const h1 = screen.getByRole('heading', { level: 1, name: 'Записи' });
    expect(h1.className).toBe('ds-h1');
    expect(screen.getByRole('link').closest('.ds-page-head-top')).toBeTruthy();
    expect(screen.getByRole('button').parentElement).toBe(h1.parentElement);
    expect(container.querySelector('.ds-sub')).toBeNull();
    expect(container.querySelector('.ds-page-head-row--inline')).toBeNull();
  });

  it('без надписи и действий пустого ряда нет; рисунок скрыт от диктора', () => {
    const { container } = render(<PageHeader title="Записи" sub="12 записей" sign={<svg />} />);
    expect(container.querySelector('.ds-page-head-top')).toBeNull();
    expect(screen.getByText('12 записей').className).toBe('ds-sub');
    expect(container.querySelector('svg')!.parentElement!.getAttribute('aria-hidden')).toBe('true');
  });
});
