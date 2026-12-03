import { WORK_THEMES } from './constants';

/** Якоря внутри панелей: ссылка с таким хэшем (#anxiety, объявления Директа) раскрывает свою строку. */
const ANCHORS: Record<string, string[]> = {
  work: WORK_THEMES.flatMap((t) => (t.id ? [t.id] : [])),
};
// Хэши разделов старого вида визитки: ими могли остаться ссылки снаружи и в бегущей строке из админки.
const LEGACY: Record<string, string> = { about: 'trust' };
const ROW_IDS = ['work', 'approach', 'education', 'trust', 'process', 'prices', 'boundaries', 'faq'];

export const rowForHash = (hash: string): string | undefined =>
  LEGACY[hash] ?? ROW_IDS.find((id) => id === hash || ANCHORS[id]?.includes(hash));
