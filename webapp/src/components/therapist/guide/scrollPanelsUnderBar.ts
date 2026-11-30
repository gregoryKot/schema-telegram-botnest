import { isReducedMotion } from '../../../../../shared/src/utils/reducedMotion';

/**
 * Прилипшая полоса вкладок: новая вкладка встаёт под неё с начала. Двигаем только тело листа (.cfs-body):
 * scrollIntoView листал и предков (окно), и шапка с «Закрыть» уезжала.
 */
export function scrollPanelsUnderBar(bar: HTMLElement, panels: HTMLElement): void {
  const body = bar.closest<HTMLElement>('.cfs-body');
  if (!body || bar.getBoundingClientRect().top > body.getBoundingClientRect().top + 1) return; // полоса не прилипла
  requestAnimationFrame(() => {
    const margin = parseFloat(getComputedStyle(panels).scrollMarginTop) || 0;
    const top = body.scrollTop + panels.getBoundingClientRect().top - body.getBoundingClientRect().top - margin;
    body.scrollTo?.({ top, behavior: isReducedMotion() ? 'auto' : 'smooth' }); // jsdom метода не имеет
  });
}
