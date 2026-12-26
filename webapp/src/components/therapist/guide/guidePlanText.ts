import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import { liftCites } from './guideTextModel';

/** Текст без меток книг, без двойных пробелов и «висящей» точки: для пункта плана клиента (источник там показан строкой «Из справочника»). */
export const withoutCites = (text: string): string =>
  liftCites(text).text.replace(/ {2,}/g, ' ').replace(/ +([.,;:!?…])/g, '$1').trim();

/**
 * Поле с советами → советы: абзац автора — один совет со всеми его пояснениями; строки «— …» остаются у своего абзаца.
 * По предложениям не режется: пояснение отдельным пунктом плана читается как второе дело.
 */
export function splitAdvice(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split(/\n+/).map((l) => l.trim()).filter(Boolean)) {
    const last = out.length - 1;
    if (last >= 0 && (/^[—–•-]\s/.test(line) || out[last].endsWith(':'))) out[last] += `\n${line}`;
    else out.push(line);
  }
  return out;
}

/** Имя кнопки «В план» у пункта — его первая фраза без меток книг. */
export const pointLabel = (text: string) => liftCites(splitSentences(text)[0] ?? text).text;
