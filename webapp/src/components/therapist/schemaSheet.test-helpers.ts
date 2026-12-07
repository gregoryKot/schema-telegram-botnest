import { fireEvent, screen } from '@testing-library/react';

/** «Схема случая» — пункт меню «⋯»; граф рисуется только в этом листе. */
export const openSchemaSheet = () => {
  for (const [role, name] of [['button', 'Ещё действия'], ['menuitem', /Схема случая/]] as const) fireEvent.click(screen.getByRole(role, { name }));
  return screen.getByRole('dialog', { name: 'Схема случая' });
};
