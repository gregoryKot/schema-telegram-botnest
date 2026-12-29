import type { SignKey } from '../../theme/entityLook';
import { runStarts } from '../../utils/runStarts';
import type { DigestItem, DigestRef } from './conceptDigestModel';

/** Часть строки «Коротко»: сущность (знак — у первой серии одного знака; `sep` — за ней запятая; `arrow` — за ней «→»), подпись или одинокая стрелка. */
export type DigestPart =
  | {
      kind: 'item';
      text: string;
      sign?: SignKey;
      ref?: DigestRef;
      sep: boolean;
      arrow: boolean;
    }
  | { kind: 'caption'; text: string }
  | { kind: 'arrow' };

/** Плашки строки → части текста через запятую; стрелка прилипает к сущности перед ней; подпись серию и запятую рвёт; пусто → []. */
export function digestLineParts(items: readonly DigestItem[]): DigestPart[] {
  const starts = runStarts(items.map((it, i) => it.sign ?? i));
  const parts: DigestPart[] = [];
  items.forEach((it, i) => {
    if (it.plain === 'arrow') {
      const prev = parts[parts.length - 1];
      if (prev?.kind === 'item' && !prev.arrow) prev.arrow = true;
      else parts.push({ kind: 'arrow' });
      return;
    }
    if (it.plain) {
      parts.push({ kind: 'caption', text: it.text });
      return;
    }
    const next = items[i + 1];
    parts.push({
      kind: 'item',
      text: it.text,
      sign: starts[i] ? it.sign : undefined,
      ref: it.ref,
      sep: !!next && !next.plain,
      arrow: false,
    });
  });
  return parts;
}
