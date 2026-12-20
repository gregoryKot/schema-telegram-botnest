import type { Page } from '@playwright/test';

/** «Поделиться» устройства отказал (shareCanvasImage бросает): путь листа с текстом.
 *  Буфер в headless Chromium тоже отвечает NotAllowedError — запись подменена на успешную. */
export const shareFails = (page: Page) =>
  page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = () =>
      Promise.reject(new DOMException('Share denied', 'NotAllowedError'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.resolve() },
    });
  });
