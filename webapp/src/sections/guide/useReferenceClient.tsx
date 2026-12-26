import type { GuideConceptAddFrom } from '../../../../shared/src/share/analyticsCabinetGuide';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '../../api';
import { announceConceptAppended } from '../../components/modeMap/conceptAppendedEvent';
import { useConceptClients } from './useConceptClients';
import { useScreenShare } from '../../components/appShell/screenShareMode';
import { GuideClientScope } from '../../components/therapist/guide/GuideClientScope';
import { CONCEPT_FIELD } from '../../components/therapist/guide/useDetailConceptAdd';
import { GuideClientsPickContext, type ClientConcept, type GuideEntryKind } from '../../components/therapist/guide/guideClientsPick';
import { type GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';

const NONE: readonly string[] = [];

/**
 * Клиент контекста «Справочника»: заданный карточкой (`fixed`) или выбранный тапом по имени в блоке «У клиентов»
 * листа — только для этого листа: другой лист или список зовёт `leave`. `scope` оборачивает раздел: плашка «Для клиента»
 * (с «Ко всем клиентам» только у выбранного здесь) или блок «У клиентов».
 * Запись листа дописывается в концептуализацию клиента (`add`) и снимается оттуда (`remove`) — из плашки или из блока «У клиентов».
 */
export function useReferenceClient(fixed?: GuideMarkClient) {
  const screenShare = useScreenShare(); // показ экрана: в справочнике только клиент карточки
  const { clients, roster, changed } = useConceptClients(!!fixed || screenShare);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = pickedId && !screenShare ? clients.find((c) => String(c.id) === pickedId) ?? null : null;
  const pick = useCallback((c: ClientConcept, kind: GuideEntryKind) => {
    api.trackEvent('guide_client_context_open', { from: 'guide_clients', kind });
    setPickedId(String(c.id));
  }, []);
  // Клиент листа из ⌘K (`pickNext`) встаёт, когда этот лист открылся: тогда же зовётся `leave`.
  const next = useRef<string | null>(null);
  const pickNext = useCallback((code: string) => { next.current = code; }, []);
  const leave = useCallback(() => { setPickedId(next.current); next.current = null; }, []);
  // Открытая карточка того же клиента узнаёт о перемене тем же событием, что от холста: её автосохранение не вернёт старое.
  const change = useCallback((op: 'add' | 'remove') => async (clientId: string, kind: GuideEntryKind, id: string, from: GuideConceptAddFrom) => {
    const body = { [CONCEPT_FIELD[kind]]: [id] };
    const saved = op === 'add' ? await api.appendConceptualization(clientId, body) : await api.removeFromConceptualization(clientId, body);
    if (op === 'add') api.trackEvent('guide_concept_add', { kind, from });
    else api.trackEvent('guide_concept_remove', { kind, from });
    if (!saved) return;
    changed(clientId, saved);
    announceConceptAppended({ clientId, concept: saved });
  }, [changed]);
  const add = useMemo(() => change('add'), [change]);
  const remove = useMemo(() => change('remove'), [change]);
  const pickValue = useMemo(() => ({ clients, pick, roster, add, remove }), [clients, pick, roster, add, remove]);
  const onAdd = useMemo(() => picked && ((kind: GuideEntryKind, id: string) => add(picked.id, kind, id, 'badge')), [picked, add]);
  const onRemove = useMemo(() => picked && ((kind: GuideEntryKind, id: string) => remove(picked.id, kind, id, 'badge')), [picked, remove]);
  const scope = (children: ReactNode) => (fixed || screenShare ? children : (
    <GuideClientsPickContext.Provider value={pickValue}>
      <GuideClientScope
        client={picked ?? undefined} modeIds={picked?.modeIds ?? NONE} schemaIds={picked?.schemaIds ?? NONE}
        concernIds={picked?.concernIds ?? NONE} onLeave={leave} onAdd={onAdd ?? undefined} onRemove={onRemove ?? undefined}
      >
        {children}
      </GuideClientScope>
    </GuideClientsPickContext.Provider>
  ));
  return { client: fixed ?? picked ?? undefined, scope, leave, pickNext };
}
