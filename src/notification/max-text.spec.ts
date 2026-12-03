// Текст для MAX (max-text.ts) и сверка со всеми типами очереди (правило №4):
// в MAX уходит любой тип, поэтому у каждого шаблона с кнопками обязана
// остаться хотя бы одна ссылка — иначе в MAX пришёл бы текст без выхода.
import { Markup } from 'telegraf';
import { linkLines, toMaxText } from './max-text';
import { NOTIFICATION_CHANNELS } from './notification-channels';
import { renderTemplate } from './notification.templates';
import type { NotificationType } from './notification.types';

describe('toMaxText', () => {
  it('кнопки-ссылки — строками «подпись: адрес», действия бота отброшены', () => {
    const kb = Markup.inlineKeyboard([
      [Markup.button.webApp('Открыть', 'https://schemehappens.ru/today')],
      [Markup.button.callback('Пауза', 'notify:pause')],
      [Markup.button.url('Поддержать', 'https://schemehappens.ru/donate')],
    ]);
    expect(toMaxText('Привет', kb.reply_markup)).toBe(
      'Привет\n\nОткрыть: https://schemehappens.ru/today\nПоддержать: https://schemehappens.ru/donate',
    );
  });

  it('без разметки или только с действиями — текст как есть', () => {
    expect(toMaxText('Привет')).toBe('Привет');
    const kb = Markup.inlineKeyboard([[Markup.button.callback('Реже', 'x')]]);
    expect(toMaxText('Привет', kb.reply_markup)).toBe('Привет');
  });

  it('повтор адреса и не-https адрес — не печатаются', () => {
    const markup = {
      inline_keyboard: [
        [{ text: 'A', url: 'https://x.ru/a' }],
        [{ text: 'B', url: 'https://x.ru/a' }],
        [{ text: 'C', url: 'tg://resolve?domain=x' }],
      ],
    };
    expect(linkLines(markup)).toEqual(['A: https://x.ru/a']);
  });
});

describe('сверка: каждый тип очереди доходит до MAX с выходом на сайт', () => {
  const payload = { taskId: 1, streak: 5, daysSince: 3, kind: 'need' };
  const types = Object.keys(NOTIFICATION_CHANNELS) as NotificationType[];
  it.each(types)('%s', (type) => {
    for (const form of ['ty', 'vy'] as const) {
      const tpl = renderTemplate(type, payload, form);
      if (!tpl?.keyboard) continue;
      expect(linkLines(tpl.keyboard.reply_markup).length).toBeGreaterThan(0);
    }
  });
});
