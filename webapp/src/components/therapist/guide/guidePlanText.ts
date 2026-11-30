import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import { liftCites } from './guideTextModel';

/** Текст без меток книг, без двойных пробелов и «висящей» точки: для пункта плана клиента (источник там показан строкой «Из справочника»). */
export const withoutCites = (text: string): string =>
  liftCites(text).text.replace(/ {2,}/g, ' ').replace(/ +([.,;:!?…])/g, '$1').trim();

/** Имя кнопки «В план» у пункта — его первая фраза без меток книг. */
export const pointLabel = (text: string) => liftCites(splitSentences(text)[0] ?? text).text;
