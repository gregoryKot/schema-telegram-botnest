import { getProposedModeById } from '../content/modeProposed';
import type { ModeGuide } from './types';

/** Одна строка под «Что сказать клиенту» и «Задания»: реплики и задания идут без ссылок и книжными не являются. */
export const SAMPLE_WORDING_NOTE =
  'Примеры формулировок составлены для справочника, это не цитаты из книг.';

/** Одна строка под «Что делать» неофициального режима, у которого источник дал только определение. */
export const COMPILED_PRACTICE_NOTE =
  'Определение режима взято из статьи. Как с ним работать — вывод составителей справочника.';

const CHANNELS = [
  'relationship',
  'cognitive',
  'experiential',
  'behavioral',
] as const;
const CITE = /\[[^\]]+\]/;

/** Неофициальный режим, у которого каналы работы есть, но ни один не опирается на ссылку. */
export function isCompiledPractice(guide: ModeGuide): boolean {
  if (!getProposedModeById(guide.modeId)) return false;
  const channels = CHANNELS.map((key) => guide[key]?.trim()).filter(
    Boolean,
  ) as string[];
  return channels.length > 0 && !channels.some((text) => CITE.test(text));
}
