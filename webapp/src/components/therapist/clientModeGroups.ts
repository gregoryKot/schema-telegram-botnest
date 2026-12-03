import { MODE_GROUPS } from '../../schemaTherapyData';
import { MODE_GROUP_HUE } from '../../lib/tone';
import type { TermGroup } from './clientOverviewModel';

/** Активные режимы по группам (порядок — как в справочнике; пустые группы опущены); `hue` — оттенок черты группы. */
export function groupModesByGroup(activeIds: readonly string[]): TermGroup[] {
  const groups: TermGroup[] = [];
  for (const g of MODE_GROUPS) {
    const items = g.items.filter((m) => activeIds.includes(m.id)).map((m) => ({ id: m.id, name: m.name }));
    if (items.length > 0) groups.push({ id: g.id, name: g.group, hue: MODE_GROUP_HUE[g.id], items });
  }
  return groups;
}
