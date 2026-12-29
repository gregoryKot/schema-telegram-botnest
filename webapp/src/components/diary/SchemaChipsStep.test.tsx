// @vitest-environment jsdom
// Шаг «Схемы»: под названием — суть одной фразой; свои схемы неизвестны — путь в тест, выбор не теряется.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { SchemaChipsStep } from './SchemaChipsStep';
import { getSchemaById } from '../../schemaTherapyData';
import { glue } from '../../../../shared/src/utils/typo';

vi.mock('../YSQTestSheet', () => ({
  YSQTestSheet: ({ onClose }: { onClose: () => void }) => <button onClick={onClose}>закрыть тест</button>,
}));
afterEach(cleanup);

const show = (activeSchemaIds?: string[]) => render(
  <SchemaChipsStep schemaIds={['abandonment']} onToggle={vi.fn()} activeSchemaIds={activeSchemaIds}
    showAllSchemas={false} onToggleShowAll={vi.fn()} />,
);

describe('SchemaChipsStep', () => {
  it('под названием схемы — фраза о сути', () => {
    show();
    const chip = screen.getByRole('button', { name: /Покинутость/ });
    expect(chip.textContent).toContain(glue(getSchemaById('abandonment')!.desc));
  });

  it('свои схемы неизвестны — тест открывается и закрывается, выбранное на месте', async () => {
    show([]);
    fireEvent.click(screen.getByRole('button', { name: 'Не знаю своих схем — пройти тест' }));
    fireEvent.click(await screen.findByRole('button', { name: 'закрыть тест' }));
    expect(screen.getByRole('button', { name: /Покинутость/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('свои схемы уже есть — ссылки на тест нет', () => {
    show(['abandonment']);
    expect(screen.queryByRole('button', { name: /пройти тест/ })).toBeNull();
  });
});
