import { useState } from 'react';
import { hasEntry, useGuideClient } from './guideClientContext';
import type { GuideEntryKind } from './guideClientsPick';
import { GuideClientsBlock } from './GuideClientsBlock';
import { GuidePlanClients } from './GuidePlanClients';

const FAILED = { add: 'Не удалось добавить в концептуализацию', remove: 'Не удалось убрать из концептуализации' } as const;

/**
 * Плашка шапки листа справочника, открытого для клиента: «Для клиента: имя» и, если режим, схема или запрос листа есть в его
 * концептуализации, строка об этом и «Убрать из концептуализации», иначе «Добавить в концептуализацию» (контекст «Справочника» и
 * карточка клиента); «Ко всем клиентам» — снять клиента, если он выбран в «Справочнике» (действует только на этот лист). Без клиента у режима, схемы и запроса — блок
 * «У клиентов» и «В плане у». У техники `kind` не передают (только первая строка), её id — `technique`: для «В плане у».
 */
export function GuideClientBadge({ kind, id, technique }: { kind?: GuideEntryKind; id?: string; technique?: string }) {
  const ctx = useGuideClient();
  const [state, setState] = useState<'idle' | 'busy' | 'add' | 'remove'>('idle');
  if (!ctx) {
    return (
      <>
        {kind && id && <GuideClientsBlock kind={kind} id={id} />}
        {kind && id && <GuidePlanClients kind={kind} id={id} />}
        {technique && <GuidePlanClients kind="technique" id={technique} />}
      </>
    );
  }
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
        {ctx.onLeave && <span className="gd-for-client-has">Отметки и «В план» на этом листе — этому клиенту</span>}
        {has && <span className="gd-for-client-has">Уже в концептуализации</span>}
        {run && (
          <button type="button" className="ds-btn ds-btn--secondary" disabled={state === 'busy'} onClick={onRun}>
            {has ? 'Убрать из концептуализации' : 'Добавить в концептуализацию'}
          </button>
        )}
        {(state === 'add' || state === 'remove') && <span className="tb-error" role="alert">{FAILED[state]}</span>}
      </div>
      {ctx.onLeave && <button type="button" className="gd-for-client-leave" onClick={ctx.onLeave}>Ко всем клиентам</button>}
    </div>
  );
}
