import type { ClientDetail } from '../clientSheetTypes';
import { useDetailConceptChange } from '../guide/useDetailConceptAdd';
import { YsqCrossCheck } from './YsqCrossCheck';

/** Сверка с YSQ карточки клиента: «добавить»/«убрать» — тем же путём, что из справочника (событие обновляет вкладку сразу). */
export function YsqCrossCheckLive({ detail }: { detail: ClientDetail }) {
  const clientId = detail.selectedClient?.telegramId;
  const add = useDetailConceptChange(clientId, 'add');
  const remove = useDetailConceptChange(clientId, 'remove');
  return (
    <YsqCrossCheck ysqActiveIds={detail.ysqSchemaIds} latest={detail.clientData?.ysqHistory?.[0]} conceptSchemaIds={detail.activeSchemaIds}
      onAdd={id => add('schema', id)} onRemove={id => remove('schema', id)} />
  );
}
