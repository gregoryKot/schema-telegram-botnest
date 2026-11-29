import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';

/** Суть листа: в шапке — первая фраза, остаток — первым абзацем под шапкой. Фраза длиннее лимита остаётся как есть. */
export function splitLede(text: string): { head: string; rest: string } {
  const [head = '', ...tail] = splitSentences(text.trim());
  return { head, rest: tail.join(' ') };
}
