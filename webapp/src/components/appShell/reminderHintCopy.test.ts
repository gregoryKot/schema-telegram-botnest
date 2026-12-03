import { describe, it, expect } from 'vitest';
import { reminderHintCopy } from './reminderHintCopy';

const ty = (a: string) => a;
const vy = (_a: string, b: string) => b;

describe('reminderHintCopy', () => {
  it('канал есть — обещает и называет его, включать нечего', () => {
    expect(reminderHintCopy(ty, 9, 'telegram', 'off')).toEqual({
      text: 'В 09:00 напомню о дне в Telegram. Время и выключение — в настройках.', canEnable: false,
    });
    expect(reminderHintCopy(ty, 21, 'push', 'on').text).toMatch(/В 21:00 напомню о дне уведомлением/);
    expect(reminderHintCopy(ty, 9, 'max', 'off').text).toMatch(/^В 09:00 напомню о дне в MAX./);
  });

  it('подписка только что встала, настройки ещё старые — уже обещает', () => {
    expect(reminderHintCopy(ty, 21, null, 'on').text).toMatch(/напомню о дне уведомлением/);
  });

  it('канала нет — не обещает; включить предлагает только там, где это сработает', () => {
    const off = reminderHintCopy(ty, 21, null, 'off');
    expect(off.text).toBe('Напоминание в 21:00 пока некуда прислать. Включи уведомления — и оно придёт сюда.');
    expect(off.canEnable).toBe(true);
    expect(reminderHintCopy(vy, 21, null, 'off').text).toMatch(/Включите уведомления/);
    for (const state of ['denied', 'ios-install', 'unsupported', null] as const) {
      const copy = reminderHintCopy(vy, 21, null, state);
      expect(copy.text).toMatch(/^Напоминание в 21:00 пока некуда прислать\. /);
      expect(copy.text).not.toMatch(/напомню/);
      expect(copy.canEnable).toBe(false);
    }
    expect(reminderHintCopy(vy, 21, null, 'denied').text).toMatch(/разрешите их для schemehappens\.ru или привяжите Telegram/);
    expect(reminderHintCopy(ty, 21, null, 'ios-install').text).toMatch(/с экрана «Домой»/);
  });
});
