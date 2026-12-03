import type { ModeMapNode } from '../../api';
import { hasGuideEntry, useGuideTermOpen, type GuideTermRef } from '../therapist/guide/guideTermContext';

/** Запись справочника за фигурой: режим из справочника, схема (и схема опыта), потребность. */
function nodeGuideRef({ type, data }: Pick<ModeMapNode, 'type' | 'data'>): GuideTermRef | null {
  if (data.modeId) return { kind: 'mode', id: data.modeId };
  if ((type === 'schema' || type === 'origin') && data.schemaId) return { kind: 'schema', id: data.schemaId };
  if (type === 'need' && data.needId) return { kind: 'need', id: data.needId };
  return null;
}

/**
 * Панель фигуры в карте клиента у терапевта: переход к записи справочника (тот же лист, что у имён в карточке).
 * Своя фигура без записи и карта вне карточки клиента (клиент у себя) строки не дают.
 */
export function NodeGuideLink({ node }: { node: ModeMapNode }) {
  const open = useGuideTermOpen();
  const ref = nodeGuideRef(node);
  if (!open || !ref || !hasGuideEntry(ref)) return null;
  return (
    <button type="button" className="ds-link" style={{ minHeight: 44, textAlign: 'left' }} onClick={() => open(ref)}>
      {ref.kind === 'mode' ? 'Режим' : ref.kind === 'schema' ? 'Схема' : 'Потребность'} в справочнике →
    </button>
  );
}
