// «Когда давать» задания каталога: режимы и схемы, в чьём «Между сессиями» стоит текст, — с именем
// из общих каталогов; каждый открывается листом раздела справочника (TaskCatalogSection).
import {
  getModeById,
  getSchemaById,
} from '../../schemaTherapy/schemaTherapyData';
import type { CatalogVariant } from './taskCatalog';

/** Раздел справочника, откуда текст задания: лист режима или схемы. */
export interface CatalogSource {
  kind: 'mode' | 'schema';
  id: string;
  name: string;
}

/** Режимы и схемы варианта с записью в общих каталогах; нет записи — нет и раздела. */
export function catalogTaskSources(variant: CatalogVariant): CatalogSource[] {
  const sources: (CatalogSource | null)[] = [
    ...variant.forModes.map((id) => {
      const name = getModeById(id)?.name;
      return name ? { kind: 'mode' as const, id, name } : null;
    }),
    ...variant.forSchemas.map((id) => {
      const name = getSchemaById(id)?.name;
      return name ? { kind: 'schema' as const, id, name } : null;
    }),
  ];
  return sources.filter((s): s is CatalogSource => s !== null);
}
