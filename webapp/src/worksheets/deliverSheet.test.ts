// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ id: 'web', platform: 'web', openLink: vi.fn(), makePdf: vi.fn() }));
vi.mock('../../../shared/src/host', () => ({ getHost: () => ({ id: h.id, platform: h.platform, openLink: h.openLink }) }));
vi.mock('./pdf/makePdf', () => ({ makePdf: h.makePdf }));

import { deliverSheet } from './deliverSheet';

const filled = { id: 'letter' as const, answers: { text: 'личное' } };
const share = vi.fn();
const click = vi.fn();
const denied = () => new DOMException('x', 'NotAllowedError');

beforeEach(() => {
  vi.clearAllMocks();
  share.mockReset();
  h.id = 'web';
  h.platform = 'ios';
  h.makePdf.mockResolvedValue(new File(['x'], 'a.pdf'));
  URL.createObjectURL = vi.fn(() => 'blob:x');
  HTMLAnchorElement.prototype.click = click;
  Object.assign(navigator, { share, canShare: () => true });
});

describe('deliverSheet', () => {
  it('компьютер и Android: файл скачивается, шторка не нужна', async () => {
    h.platform = 'android';
    expect(await deliverSheet(filled, 'ty')).toBe('saved');
    expect(share).not.toHaveBeenCalled();
  });

  it('iPhone: шторка, отмена — и следующее нажатие снова работает', async () => {
    share.mockRejectedValueOnce(new DOMException('x', 'AbortError'));
    expect(await deliverSheet(filled, 'ty')).toBe('cancelled');
    share.mockResolvedValueOnce(undefined);
    expect(await deliverSheet(filled, 'ty')).toBe('shared');
    expect(click).not.toHaveBeenCalled();
  });

  it('лист готовился дольше, чем живёт нажатие: второе отдаёт готовый файл без сборки', async () => {
    share.mockRejectedValueOnce(denied()).mockResolvedValueOnce(undefined);
    expect(await deliverSheet(filled, 'ty')).toBe('press_again');
    expect(await deliverSheet(filled, 'ty')).toBe('shared');
    expect(h.makePdf).toHaveBeenCalledTimes(1);
  });

  it('шторка запрещена и со второго раза: сайт скачивает, мессенджер зовёт в браузер', async () => {
    share.mockRejectedValue(denied());
    await deliverSheet(filled, 'ty');
    expect(await deliverSheet(filled, 'ty')).toBe('saved');
    h.id = 'telegram';
    await deliverSheet(filled, 'ty');
    expect(await deliverSheet(filled, 'ty')).toBe('browser_only');
  });
});
