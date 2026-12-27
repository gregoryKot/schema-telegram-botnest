// Раскраска знаков потребностей на canvas: основная форма — цвет потребности, вторая — он же светлее.
import { NEED_INK_ORDER, needDataInk } from './ink';

/** color-mix(in oklch, --need-N 45%, white) значением: canvas смесь не разбирает. */
const NEED_SOFT = ['#f6b4a3', '#d9bd9b', '#a0c0f3', '#e1abdf', '#a1cabb'];

/** Пять полосок трекера и знаки потребностей; у остальных знаков своей раскраски нет. */
export function needSignFills(sign: string): (string | null)[] | undefined {
  if (sign === 'strokes') return NEED_INK_ORDER.map(needDataInk);
  const id = sign.startsWith('need_') ? sign.slice(5) : '';
  const main = needDataInk(id);
  if (!main) return undefined;
  const soft = NEED_SOFT[(NEED_INK_ORDER as readonly string[]).indexOf(id)];
  // У автономии первой фигурой идёт земля, а не полоска.
  return id === 'autonomy' ? [soft, main] : [main, soft];
}
