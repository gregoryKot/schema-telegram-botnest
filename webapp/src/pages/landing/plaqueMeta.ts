import { WORK_THEMES } from './constants';

/** Якоря внутри панелей: ссылка с таким хэшем (#anxiety, объявления Директа) раскрывает свою строку. */
const ANCHORS: Record<string, string[]> = {
  work: WORK_THEMES.flatMap((t) => (t.id ? [t.id] : [])),
};
const LEGACY: Record<string, string> = { about: 'trust' }; // хэши старой визитки: внешние ссылки, бегущая строка из админки
const ROW_IDS = ['work', 'approach', 'education', 'trust', 'process', 'prices', 'boundaries', 'faq'];
export const rowForHash = (hash: string): string | undefined =>
  LEGACY[hash] ?? ROW_IDS.find((id) => id === hash || ANCHORS[id]?.includes(hash));
