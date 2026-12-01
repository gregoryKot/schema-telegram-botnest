import { useState } from 'react';
import { hasEntry, useGuideClient } from './guideClientContext';
import type { GuideEntryKind } from './guideClientsPick';
import { GuideClientsBlock } from './GuideClientsBlock';

const FAILED = { add: 'Не удалось добавить в концептуализацию', remove: 'Не удалось убрать из концептуализации' } as const;

/**
 * Плашка шапки листа справочника, открытого для клиента: «Для клиента: имя» и, если режим, схема или запрос листа есть в его
 * концептуализации, строка об этом и «Убрать из концептуализации», иначе «Добавить в концептуализацию» (контекст «Справочника» и
 * карточка клиента); «Выйти» — из контекста, если он выбран в «Справочнике». Без клиента у режима, схемы и запроса — блок
 * «У клиентов». У техники `kind` не передают: у неё только первая строка.
 */
export function GuideClientBadge({ kind, id }: { kind?: GuideEntryKind; id?: string }) {
  const ctx = useGuideClient();
  const [state, setState] = useState<'idle' | 'busy' | 'add' | 'remove'>('idle');
  if (!ctx) return kind && id ? <GuideClientsBlock kind={kind} id={id} /> : null;
  const has = !!kind && !!id && hasEntry(ctx, kind, id);
  const op = has ? 'remove' : 'add';
  const run = kind && id ? (has ? ctx.onRemove : ctx.onAdd) : undefined;
  const onRun = () => {
    setState('busy');
    run?.(kind!, id!).then(() => setState('idle'), () => setState(op));
  };
  return (
    <div className="gd-for-client">
      <div className="gd-for-client-text">
        <span className="gd-for-client-name">Для клиента: {ctx.client.name}</span>
        {has && <span className="gd-for-client-has">Есть в концептуализации {ctx.client.name}</span>}
        {run && (
          <button type="button" className="ds-btn ds-btn--secondary" disabled={state === 'busy'} onClick={onRun}>
            {has ? 'Убрать из концептуализации' : 'Добавить в концептуализацию'}
          </button>
        )}
        {(state === 'add' || state === 'remove') && <span className="tb-error" role="alert">{FAILED[state]}</span>}
      </div>
      {ctx.onLeave && <button type="button" className="gd-for-client-leave" aria-label="Выйти из контекста клиента" onClick={ctx.onLeave}>Выйти</button>}
    </div>
  );
}
