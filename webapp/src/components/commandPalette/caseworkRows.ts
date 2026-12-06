// Пункты плана, выданные задания и карты режимов в общем поиске кабинета: по заголовку из concept-index
// (src/therapy/casework-titles.ts — только первая строка, без полного текста). Строка ведёт на вкладку карточки,
// пункт плана — сразу к пункту (`?item=`, clientObjectParam.ts); у карт и заданий своего адреса пока нет.
import { ROW_SCORE, rowScore } from '../../../../shared/src/search/rankRows';
import { clientDisplayName } from '../../../../shared/src/therapy/clientInitials';
import { clientRef } from '../../../../shared/src/utils/clientRef';
import type { api } from '../../api';
import type { ClientTab } from '../therapist/clientSheetTypes';
import { CLIENT_TAB_LABELS } from '../therapist/clientTabLabels';
import { TAB_OBJECT, withObjectId } from '../therapist/clientObjectParam';
import { clientCardPath } from '../therapist/clientTabRoute';
import { clientMark } from './clientRows';
import type { CmdRow } from './cmdRow';
import type { PaletteInput } from './paletteRows';

export type CaseworkTitle = NonNullable<Awaited<ReturnType<typeof api.getConceptIndex>>['titles']>[number];
export const CASEWORK_GROUP = 'В карточках клиентов';
/** Сколько строк видно по запросу. */
export const CASEWORK_SHOWN = 8;

const TAB: Record<CaseworkTitle['kind'], ClientTab> = { plan: 'plan', task: 'tasks', map: 'mode_map' };
const tabLabel = (tab: ClientTab) => CLIENT_TAB_LABELS.find(([t]) => t === tab)?.[1] ?? '';

function objectPath(ref: string, tab: ClientTab, id: number): string {
  const param = TAB_OBJECT[tab];
  return clientCardPath(ref, tab) + (param ? withObjectId('', param, id) : '');
}

/** Только по запросу и не при «Показе экрана»; заголовок клиента вне списка — без строки. */
export function caseworkRows({ casework, clients, screenShare, query, run }: PaletteInput): { row: CmdRow; score: number }[] {
  if (screenShare || query.trim() === '') return [];
  const byId = new Map(clients.map((c) => [String(c.telegramId), c]));
  return casework
    .flatMap((t) => {
      const c = byId.get(t.clientId);
      const score = c ? rowScore(t.title, '', query) : ROW_SCORE.none;
      if (!c || score <= ROW_SCORE.none) return [];
      const tab = TAB[t.kind];
      const row: CmdRow = {
        key: `casework:${t.kind}:${t.id}`, kind: 'client_tab', group: CASEWORK_GROUP, label: t.title,
        sub: `${clientDisplayName(c)} · ${tabLabel(tab)}`, mark: clientMark(c), search: t.title,
        action: () => run.path(objectPath(clientRef(c), tab, t.id)),
      };
      return [{ row, score }];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, CASEWORK_SHOWN);
}
