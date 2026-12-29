// Названия полос в «Подробнее о карте» — те же слова, что в сводке (MapFocusBlocks).
import { findTestGroupByModeId } from '../mode/modeTest';

export const LANE_TITLES = {
  healthy: 'Кто поддерживает',
  stage: 'Кто выходит вперёд',
  backstage: 'Кого прикрывает',
};

/** Прикрывает только копинг: без него детская часть сама впереди, а Критик никого не прикрывает. */
export function backstageTitle(stageLead: string | undefined): string {
  if (!stageLead) return LANE_TITLES.stage;
  return findTestGroupByModeId(stageLead)?.id === 'critic'
    ? 'Кто ещё выходит вперёд'
    : LANE_TITLES.backstage;
}
