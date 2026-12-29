// Чтение и запись полей вкладки «Концептуализация» из вопросов: факт остаётся там, где живёт.
import { getModeById } from '../../../../../../shared/src/schemaTherapy/schemaTherapyData';
import type { ConceptTextField } from '../../../../../../shared/src/therapy/clientSheetHelpers';
import { emptyModeLink, upsertModeLink } from '../../../../../../shared/src/therapy/conceptGraph/modeLinks';
import type { Binding, Doc, FcTabFields } from '../fcTypes';

const patchTab = (d: Doc, part: FcTabFields): Doc => ({ ...d, tab: { ...d.tab, ...part } });

export const tabText = (key: ConceptTextField): Binding<string> => ({
  value: (d) => d.tab?.[key] ?? '',
  set: (d, v) => patchTab(d, { [key]: v }),
});

export const tabSchemas: Binding<string[]> = {
  value: (d) => d.tab?.schemaIds ?? [],
  set: (d, schemaIds) => patchTab(d, { schemaIds }),
};

/** Режимы вкладки из этих групп; остальные, в том числе свои режимы терапевта, правка не трогает. */
export function tabModes(groups: string[]): Binding<string[]> {
  const own = (id: string) => groups.includes(getModeById(id)?.groupId ?? '');
  return {
    value: (d) => (d.tab?.modeIds ?? []).filter(own),
    set: (d, v) => patchTab(d, { modeIds: [...(d.tab?.modeIds ?? []).filter((id) => !own(id)), ...v] }),
  };
}

/** Текст о режиме клиента: `manifest` — как проявляется, `origin` — откуда взялся. */
export const tabModeText = (id: string, key: 'manifest' | 'origin'): Binding<string> => {
  const link = (d: Doc) => d.tab?.modeLinks?.find((l) => l.modeId === id);
  return {
    value: (d) => link(d)?.[key] ?? '',
    set: (d, v) => patchTab(d, { modeLinks: upsertModeLink(d.tab?.modeLinks ?? [], { ...(link(d) ?? emptyModeLink(id)), [key]: v }) }),
  };
};
