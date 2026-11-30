// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setMotionPref } from '../../../../../shared/src/utils/reducedMotion';
import { scrollPanelsUnderBar } from './scrollPanelsUnderBar';

const rect = (top: number) => ({ top }) as DOMRect;

function setup(barTop: number) {
  const body = document.createElement('div');
  body.className = 'cfs-body';
  body.scrollTop = 100;
  const bar = document.createElement('div');
  const panels = document.createElement('div');
  body.append(bar, panels);
  document.body.append(body);
  body.getBoundingClientRect = () => rect(50);
  bar.getBoundingClientRect = () => rect(barTop);
  panels.getBoundingClientRect = () => rect(400);
  panels.style.scrollMarginTop = '72px';
  const scrollTo = vi.fn();
  body.scrollTo = scrollTo as unknown as typeof body.scrollTo;
  return { bar, panels, scrollTo };
}

describe('scrollPanelsUnderBar', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { cb(0); return 0; });
    document.documentElement.removeAttribute('data-reduce-motion');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
    setMotionPref('system');
    document.documentElement.removeAttribute('data-reduce-motion');
  });

  it('полоса не прилипла — не двигаем', () => {
    const { bar, panels, scrollTo } = setup(200);
    scrollPanelsUnderBar(bar, panels);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('прилипла — тело листа встаёт началом панели под полосу', () => {
    const { bar, panels, scrollTo } = setup(50);
    scrollPanelsUnderBar(bar, panels);
    expect(scrollTo).toHaveBeenCalledWith({ top: 100 + 400 - 50 - 72, behavior: 'smooth' });
  });

  it('при пониженной анимации — без плавности', () => {
    setMotionPref('reduced');
    const { bar, panels, scrollTo } = setup(50);
    scrollPanelsUnderBar(bar, panels);
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
  });
});
