// Чистые вычисления вкладки «Обзор»: группировка схем по доменам. Цвета не здесь — только hue (lib/tone.ts).
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import { DOMAIN_HUE } from '../../lib/tone';

export interface TermGroup {
  id: string;
  name: string;
  hue: number;
  items: { id: string; name: string }[];
}

/** Активные схемы, сгруппированные по доменам (порядок доменов — как в справочнике; пустые домены опущены). */
export function groupSchemasByDomain(activeIds: readonly string[]): TermGroup[] {
  const tiles: TermGroup[] = [];
  for (const d of SCHEMA_DOMAINS) {
    const items = d.schemas.filter((s) => activeIds.includes(s.id)).map((s) => ({ id: s.id, name: s.name }));
    if (items.length > 0) tiles.push({ id: d.id, name: d.domain, hue: DOMAIN_HUE[d.id], items });
  }
  return tiles;
}
