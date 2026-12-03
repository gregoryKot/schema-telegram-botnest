import { fireEvent, screen } from '@testing-library/react';

/** Кнопка «Схема» в шапке вкладки открывает лист «Схема случая»; граф рисуется только в нём. */
export const openSchemaSheet = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Схема' }));
  return screen.getByRole('dialog', { name: 'Схема случая' });
};
