import type { StevensTechniqueId } from './techniqueIdsStevens';

/** Групповые упражнения из книги Райс и Фогель об эмпатической конфронтации (карта «Райс-Фогель»). */
export type ReissTechniqueId =
  'boundary_walk_demo' | 'detached_paper_masks' | 'double_asking';

/** Хвост цепочки: техники Стивенс–Рёдигер и Райс–Фогель. */
export type StevensReissTechniqueId = StevensTechniqueId | ReissTechniqueId;
