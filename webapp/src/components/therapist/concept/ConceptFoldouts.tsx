import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptVersionHistory } from './ConceptVersionHistory';
import { YsqCrossCheck } from './YsqCrossCheck';
import { ysqFoldTitle } from './conceptHeadText';

// Сверка с YSQ и история версий под содержанием вкладки, свёрнутые (#879). Раньше
// стояли в правой колонке doc-grid: на ноутбуке она отнимала у схемы ширину
// (четыре колонки — от 960px), а на телефоне правой колонки нет вовсе. Заголовок
// раскрывашки несёт число, чтобы решать «открывать или нет», не открывая. Обе — строками между линиями на бумаге вкладки, без белой коробки.
export function ConceptFoldouts({ detail }: { detail: ClientDetail }) {
  const { ysqSchemaIds, activeSchemaIds, concept, clientData } = detail;
  const missing = ysqSchemaIds.filter(id => !activeSchemaIds.includes(id)).length;
  const versions = concept?.history?.length ?? 0;
  if (ysqSchemaIds.length === 0 && versions === 0) return null;
  return (
    <div className="tcp-folds">
      {ysqSchemaIds.length > 0 && (
        <Disclosure classes={DS_FOLD} className="tcp-fold" title={ysqFoldTitle(missing)}>
          <YsqCrossCheck ysqActiveIds={ysqSchemaIds} latest={clientData?.ysqHistory?.[0]} conceptSchemaIds={activeSchemaIds} />
        </Disclosure>
      )}
      {versions > 0 && (
        <Disclosure classes={DS_FOLD} className="tcp-fold" title={`История версий · ${versions}`}>
          <ConceptVersionHistory detail={detail} />
        </Disclosure>
      )}
    </div>
  );
}
