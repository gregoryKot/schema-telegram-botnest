import { getHost } from '../../../shared/src/host';
import { LATE_HOST_READS_MS } from '../../../shared/src/host/lateHostReads';
import { themeBg } from '../utils/theme';
import { paintChromeColor } from './chromeColor';

let done = false;
/** Только для тестов. */
export const _resetInitHostForTests = () => {
  done = false;
};

/** Один раз за жизнь вкладки: «готово», разворот на весь экран, цвет шапки.
 *  В браузере ничего не делает; возвращает отмену перечитываний (для тестов). */
export function initHost(): () => void {
  const run = () => {
    if (done) return;
    const host = getHost();
    if (host.id === 'web') return;
    done = true;
    host.ready();
    host.expand();
    paintChromeColor(themeBg()); // SDK async: тема могла покраситься до него
  };
  run();
  if (done) return () => {};
  const timers = LATE_HOST_READS_MS.map((ms) => setTimeout(run, ms));
  return () => timers.forEach(clearTimeout);
}
