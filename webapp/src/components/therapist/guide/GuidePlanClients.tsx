import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import { GUIDE_PLAN_CLIENT_OPEN_EVENT } from '../../../../../shared/src/share/analyticsCabinetGuide';
import { clientRef } from '../../../../../shared/src/utils/clientRef';
import { api } from '../../../api';
import { useScreenShare } from '../../appShell/screenShareMode';
import { SheetBackContext } from '../ConceptFullscreenSheet';
import { clientCardPath } from '../clientTabRoute';
import { GuideClientsPickContext, clientsWithPlan, type GuideClientsPick } from './guideClientsPick';

/**
 * Строка «В плане у» на листе записи справочника без клиента: у кого в плане есть пункт из этой записи. Тап по имени —
 * вкладка «План работы» его карточки (листы страницы сначала снимаются). Таких клиентов нет — строки нет.
 */
export function GuidePlanClients({ kind, id }: { kind: GuideArticleKind; id: string }) {
  const ctx = useContext(GuideClientsPickContext);
  const screenShare = useScreenShare(); // показ экрана: других клиентов не видно
  return screenShare || !ctx ? null : <PlanHolders ctx={ctx} kind={kind} id={id} />;
}

// Контекст выбора клиентов есть только в разделе «Справочник» (внутри роутера): навигация — здесь, а не у листа вне его.
function PlanHolders({ ctx, kind, id }: { ctx: GuideClientsPick; kind: GuideArticleKind; id: string }) {
  const back = useContext(SheetBackContext);
  const navigate = useNavigate();
  const holders = clientsWithPlan(ctx.clients, kind, id).flatMap((c) => {
    const who = ctx.roster.find((r) => String(r.telegramId) === String(c.id));
    return who ? [{ name: c.name, path: clientCardPath(clientRef(who), 'plan') }] : [];
  });
  if (holders.length === 0) return null;
  const open = (path: string) => {
    api.trackEvent(GUIDE_PLAN_CLIENT_OPEN_EVENT);
    if (back) back(() => navigate(path), { whole: true });
    else navigate(path);
  };
  return (
    <section aria-label="В плане у" className="gd-clients">
      <h3 className="ds-label gd-label">В плане у</h3>
      <div className="gd-clients-list">
        {holders.map((h) => (
          <button key={h.path} type="button" className="ds-btn ds-btn--secondary gd-clients-btn" onClick={() => open(h.path)}>{h.name}</button>
        ))}
      </div>
    </section>
  );
}
