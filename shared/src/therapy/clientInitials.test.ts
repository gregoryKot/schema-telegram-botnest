import { describe, it, expect } from 'vitest';
import { clientDisplayName } from './clientInitials';

// docs/open/therapy.md: клиент без имени звался «#123» на «Сегодня» и в
// сайдбаре и «ID 123» в списке, палитре ⌘K и шапке карточки.
describe('clientDisplayName — одна подпись клиента на весь кабинет', () => {
  const c = (o: {
    clientAlias?: string | null;
    name?: string | null;
    urlCode?: string;
  }) => ({
    clientAlias: null,
    name: null,
    urlCode: 'abcdefgh',
    ...o,
  });

  it('псевдоним терапевта важнее имени из аккаунта', () => {
    expect(clientDisplayName(c({ clientAlias: 'А.К.', name: 'Аня' }))).toBe(
      'А.К.',
    );
    expect(clientDisplayName(c({ name: 'Аня' }))).toBe('Аня');
  });

  it('без имени — «Без имени · код», а не «#123» или «ID 123»', () => {
    expect(clientDisplayName(c({}))).toBe('Без имени · abcdefgh');
    expect(
      clientDisplayName(c({ name: undefined, clientAlias: undefined })),
    ).toBe('Без имени · abcdefgh');
  });

  it('пустой или из пробелов псевдоним не прячет имя', () => {
    expect(clientDisplayName(c({ clientAlias: '  ', name: 'Аня' }))).toBe(
      'Аня',
    );
    expect(clientDisplayName(c({ clientAlias: '', name: '' }))).toBe(
      'Без имени · abcdefgh',
    );
  });
});
