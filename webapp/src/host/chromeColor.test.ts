// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { paintChromeColor } from './chromeColor';
import { installTelegram, removeTelegram } from './tgStub.test-helpers';

afterEach(removeTelegram);

const setters = () => ({ isVersionAtLeast: () => true, setHeaderColor: vi.fn(), setBackgroundColor: vi.fn(), setBottomBarColor: vi.fn() });

describe('paintChromeColor', () => {
  it('в Telegram красит шапку, фон и нижнюю полосу', () => {
    const tg = setters();
    installTelegram(tg);
    paintChromeColor('#f6f2eb');
    for (const fn of [tg.setHeaderColor, tg.setBackgroundColor, tg.setBottomBarColor]) {
      expect(fn).toHaveBeenCalledWith('#f6f2eb');
    }
  });

  it('вне мессенджера (SDK есть, platform unknown) методы не зовёт', () => {
    const tg = setters();
    installTelegram({ ...tg, platform: 'unknown', initData: '' });
    paintChromeColor('#f6f2eb');
    for (const fn of [tg.setHeaderColor, tg.setBackgroundColor, tg.setBottomBarColor]) {
      expect(fn).not.toHaveBeenCalled();
    }
  });

  it('клиент до 6.9 и без методов: шапку с hex не зовём, остальное не падает', () => {
    const tg = { ...setters(), isVersionAtLeast: () => false };
    installTelegram(tg);
    paintChromeColor('#14141a');
    expect(tg.setHeaderColor).not.toHaveBeenCalled();
    expect(tg.setBackgroundColor).toHaveBeenCalledWith('#14141a');
    installTelegram({});
    expect(() => paintChromeColor('#14141a')).not.toThrow();
  });
});
