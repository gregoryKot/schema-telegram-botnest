import { moreLabel } from '../../utils/moreLabel';
import { itemsText, type DigestRow } from './conceptDigestModel';

/** Сводка схем в «Коротко»: первые `keep` и «ещё N» (как у строки клиента в списке); полный перечень — в «Актуальных схемах». */
export function condenseSchemasRow(rows: DigestRow[], keep = 2): DigestRow[] {
  return rows.map((r) => {
    if (r.key !== 'schemas' || r.items.length <= keep) return r;
    const items = [
      ...r.items.slice(0, keep),
      { text: moreLabel(r.items.length - keep) },
    ];
    return { ...r, items, text: itemsText(items) };
  });
}
