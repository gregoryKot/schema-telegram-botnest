import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';

/** Суть листа: в шапке — первая фраза (до перевода строки), остаток — под шапкой срезом исходника, чтобы абзацы автора уцелели. */
export function splitLede(text: string): { head: string; rest: string } {
  const t = text.trim();
  const head = (splitSentences(t)[0] ?? '').split('\n')[0].trim();
  return { head, rest: t.slice(t.indexOf(head) + head.length).trim() };
}
