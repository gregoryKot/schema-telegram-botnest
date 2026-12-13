import { describe, it, expect } from 'vitest';
import { removeClientConfirmCopy } from './removeClientConfirm';

describe('removeClientConfirmCopy', () => {
  it('клиент с аккаунтом: данные клиента остаются, доступ закрывается', () => {
    const { title, message } = removeClientConfirmCopy({
      offline: false,
      name: 'Иван',
    });
    expect(title).toBe('Удалить клиента «Иван»?');
    expect(message).toContain('удалятся насовсем');
    expect(message).toContain(
      'Заметки по сессиям, концептуализация и графические карты',
    );
    expect(message).toContain('останутся в аккаунте клиента');
    expect(message).not.toContain('Карточка');
  });

  it('виртуальный клиент (offline): удаляется вся карточка с заданиями', () => {
    const { message } = removeClientConfirmCopy({
      offline: true,
      name: 'Иван',
    });
    expect(message).toContain('Карточка');
    expect(message).toContain(
      'заметки по сессиям, концептуализация, графические карты и задания',
    );
    expect(message).not.toContain('останутся');
  });

  it('без имени и алиаса — заголовок без кавычек', () => {
    expect(removeClientConfirmCopy({}).title).toBe(
      'Удалить клиента?',
    );
    expect(
      removeClientConfirmCopy({ name: null, clientAlias: null })
        .title,
    ).toBe('Удалить клиента?');
  });

  it('алиас приоритетнее имени', () => {
    expect(
      removeClientConfirmCopy({
        clientAlias: 'К.',
        name: 'Иван',
      }).title,
    ).toBe('Удалить клиента «К.»?');
  });

  it('старая неправда про «связь будет разорвана» не возвращается', () => {
    for (const offline of [true, false]) {
      const { message } = removeClientConfirmCopy({ offline });
      expect(message).not.toMatch(/разорван|данные сохранятся/);
    }
  });
});
