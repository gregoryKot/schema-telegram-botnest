// Разобранные моменты пути: дневник режимов без повторов (shared/path/moments).
// Строки берём из ленты journey.service — отдельный запрос читал те же страницы второй раз.
import { decrypt } from '../utils/crypto';
import { distinctMoments } from '../../shared/src/path/moments';

export const MODE_FEED_SELECT = {
  id: true,
  createdAt: true,
  modeId: true,
  fromCase: true,
  situation: true,
} as const;

export const countMoments = (
  entries: readonly { createdAt: Date; situation: string }[],
): number =>
  distinctMoments(
    entries.map((e) => ({
      createdAt: e.createdAt,
      situation: decrypt(e.situation),
    })),
  ).length;
