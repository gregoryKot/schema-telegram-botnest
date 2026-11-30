import { useState } from 'react';
import { hasEntry, useGuideClient } from './guideClientContext';
import type { GuideEntryKind } from './guideClientsPick';
import { GuideClientsBlock } from './GuideClientsBlock';

/**
 * Плашка шапки листа справочника, открытого для клиента: «Для клиента: имя» и, если режим, схема или запрос листа есть в его
 * концептуализации, строка об этом, иначе (контекст «Справочника» и карточка клиента) кнопка «Добавить в концептуализацию»; «×» — выйти из
 * контекста, если он выбран в «Справочнике». Без клиента у режима, схемы и запроса — блок «У клиентов». У техники `kind`
 * не передают: у неё только первая строка.
 */
export function GuideClientBadge({ kind, id }: { kind?: GuideEntryKind; id?: string }) {
  const ctx = useGuideClient();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  if (!ctx) return kind && id ? <GuideClientsBlock kind={kind} id={id} /> : null;
  const has = !!kind && !!id && hasEntry(ctx, kind, id);
  const add = kind && id && !has ? ctx.onAdd : undefined;
  const onAdd = () => {
    setState('busy');
    add?.(kind!, id!).then(() => setState('idle'), () => setState('failed'));
  };
  return (
    <div className="gd-for-client">
      <div className="gd-for-client-text">
        <span className="gd-for-client-name">Для клиента: {ctx.client.name}</span>
        {has && <span className="gd-for-client-has">Есть в концептуализации {ctx.client.name}</span>}
        {add && <button type="button" className="ds-btn ds-btn--secondary" disabled={state === 'busy'} onClick={onAdd}>Добавить в концептуализацию</button>}
        {state === 'failed' && <span className="tb-error" role="alert">Не удалось добавить в концептуализацию</span>}
      </div>
      {ctx.onLeave && <button type="button" className="gd-for-client-leave" aria-label="Выйти из контекста клиента" onClick={ctx.onLeave}>×</button>}
    </div>
  );
}
