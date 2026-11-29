import { hasEntry, useGuideClient } from './guideClientContext';
import { GuideClientsBlock } from './GuideClientsBlock';

/**
 * Плашка шапки листа справочника, открытого для клиента: «Для клиента: имя» и, если режим или схема листа есть в его
 * концептуализации, строка об этом; «×» — выйти из контекста, если он выбран в «Справочнике». Без клиента у режима и схемы —
 * блок «У клиентов». У техники `kind` не передают: у неё только первая строка.
 */
export function GuideClientBadge({ kind, id }: { kind?: 'mode' | 'schema'; id?: string }) {
  const ctx = useGuideClient();
  if (!ctx) return kind && id ? <GuideClientsBlock kind={kind} id={id} /> : null;
  const has = !!kind && !!id && hasEntry(ctx, kind, id);
  return (
    <div className="gd-for-client">
      <div className="gd-for-client-text">
        <span className="gd-for-client-name">Для клиента: {ctx.client.name}</span>
        {has && <span className="gd-for-client-has">Есть в концептуализации {ctx.client.name}</span>}
      </div>
      {ctx.onLeave && <button type="button" className="gd-for-client-leave" aria-label="Выйти из контекста клиента" onClick={ctx.onLeave}>×</button>}
    </div>
  );
}
