import { hasEntry, useGuideClient } from './guideClientContext';

/**
 * Плашка шапки листа справочника, открытого для клиента: «Для клиента: имя» и, если режим или схема листа есть в его
 * концептуализации, строка об этом. Без клиента — ничего. У техники `kind` не передают: у неё только первая строка.
 */
export function GuideClientBadge({ kind, id }: { kind?: 'mode' | 'schema'; id?: string }) {
  const ctx = useGuideClient();
  if (!ctx) return null;
  const has = !!kind && !!id && hasEntry(ctx, kind, id);
  return (
    <div className="gd-for-client">
      <span className="gd-for-client-name">Для клиента: {ctx.client.name}</span>
      {has && <span className="gd-for-client-has">Есть в концептуализации {ctx.client.name}</span>}
    </div>
  );
}
