import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../../api';
import { useTherapyClientList } from '../../components/therapist/useTherapyClientList';
import { GuideClientScope } from '../../components/therapist/guide/GuideClientScope';
import { GuideClientsPickContext, type ClientConcept } from '../../components/therapist/guide/guideClientsPick';
import { guideMarkClient, type GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';

const NONE: readonly string[] = [];
type Index = { clientId: string; modeIds: string[]; schemaIds: string[] }[];

/** Клиенты с записями концептуализации и именами; грузится/ошибка/пусто — пустой список, раздел не страдает. */
function useConceptClients(skip: boolean): ClientConcept[] {
  const [index, setIndex] = useState<Index>([]);
  const list = useTherapyClientList(skip);
  useEffect(() => {
    if (skip) return;
    let alive = true;
    api.getConceptIndex().then((r) => { if (alive) setIndex(r.clients); }, () => {});
    return () => { alive = false; };
  }, [skip]);
  return useMemo(() => (list ?? []).flatMap((c) => {
    const row = index.find((i) => String(i.clientId) === String(c.telegramId));
    const who = guideMarkClient(c);
    return row && who ? [{ ...who, modeIds: row.modeIds, schemaIds: row.schemaIds }] : [];
  }), [list, index]);
}

/**
 * Клиент контекста «Справочника»: заданный карточкой (`fixed`) или выбранный тапом по имени в блоке «У клиентов»
 * листа. `scope` оборачивает раздел: плашка «Для клиента» (с «×» только у выбранного здесь) или блок «У клиентов».
 */
export function useReferenceClient(fixed?: GuideMarkClient) {
  const clients = useConceptClients(!!fixed);
  const [picked, setPicked] = useState<ClientConcept | null>(null);
  const pick = useCallback((c: ClientConcept, kind: 'mode' | 'schema') => {
    api.trackEvent('guide_client_context_open', { from: 'guide_clients', kind });
    setPicked(c);
  }, []);
  const leave = useCallback(() => setPicked(null), []);
  const pickValue = useMemo(() => ({ clients, pick }), [clients, pick]);
  const scope = (children: ReactNode) => (fixed ? children : (
    <GuideClientsPickContext.Provider value={pickValue}>
      <GuideClientScope client={picked ?? undefined} modeIds={picked?.modeIds ?? NONE} schemaIds={picked?.schemaIds ?? NONE} onLeave={leave}>
        {children}
      </GuideClientScope>
    </GuideClientsPickContext.Provider>
  ));
  return { client: fixed ?? picked ?? undefined, scope };
}
