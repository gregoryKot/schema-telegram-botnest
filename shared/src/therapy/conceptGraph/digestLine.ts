import type { SignKey } from '../../theme/entityLook';
import { runStarts } from '../../utils/runStarts';
import type { DigestItem } from './conceptDigestModel';

/** Часть строки «Коротко»: сущность (знак — у первой серии одного знака, `sep` — за ней идёт «·»), подпись или стрелка. */
export type DigestPart =
  | { kind: 'item'; text: string; sign?: SignKey; sep: boolean }
  | { kind: 'caption'; text: string }
  | { kind: 'arrow' };

/** Плашки строки → части текста через « · »; подпись и стрелка серию и «·» рвут; пусто → []. */
export function digestLineParts(items: readonly DigestItem[]): DigestPart[] {
  const starts = runStarts(items.map((it, i) => it.sign ?? i));
  return items.map((it, i): DigestPart => {
    if (it.plain === 'arrow') return { kind: 'arrow' };
    if (it.plain) return { kind: 'caption', text: it.text };
    const next = items[i + 1];
    return {
      kind: 'item',
      text: it.text,
      sign: starts[i] ? it.sign : undefined,
      sep: !!next && !next.plain,
    };
  });
}
