// Вход в тест над первой группой «Моих схем» ближе 40° по оттенку (hueTooNear) берёт белый лист: иначе
// две карточки одной бумаги подряд читались одной.
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import type { ScreenBlockId } from '../../../../shared/src/screens/screenBlocks';
import { hueTooNear } from '../../../../shared/src/theme/hueGap';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { groupMineByDomain, mineGroupLook } from './mineGroups';
import { rankExpressed, type YsqScore } from './schemasModel';
import { topPair, type YsqEntryLook } from './patternsHero';

/** Оттенок первой группы «Моих схем» — листа под входом в тест; null — групп нет. */
export function firstGroupHue(ids: string[]): number | null {
  const groups = groupMineByDomain(SCHEMA_DOMAINS, ids);
  return groups.length ? mineGroupLook('schema', groups[0].id).hue : null;
}

interface TopInput {
  ysqEntry: YsqEntryLook;
  blocks: { isHidden: (id: ScreenBlockId) => boolean };
  d: { loading: boolean; ysqSchemaIds: string[]; ysqScores: Record<string, YsqScore> };
  schemaIds: string[];
}

export interface PatternsTop {
  /** Пара «Выраженные + Тест» (topPair): «Выраженные» — с данными или пока грузятся, на любой ширине. */
  pair: { expressed: boolean; tile: boolean };
  /** Вход в тест (ysqEntryLook) с листом ниже: бумага теста над первой группой «Моих схем» ближе 40° — белый лист. */
  ysqEntry: YsqEntryLook;
}

export function patternsTop({ ysqEntry, blocks, d, schemaIds }: TopInput): PatternsTop {
  const expressedCount = rankExpressed(SCHEMA_DOMAINS, d.ysqSchemaIds, d.ysqScores).length;
  const pair = topPair(ysqEntry !== 'hidden' && !blocks.isHidden('ysq_status'), d.loading, expressedCount);
  const groupHue = firstGroupHue(schemaIds);
  const entry = ysqEntry === 'paper' && hueTooNear(ENTITY_LOOK.ysq.hue, groupHue) ? 'white' : ysqEntry;
  return { pair, ysqEntry: entry };
}
