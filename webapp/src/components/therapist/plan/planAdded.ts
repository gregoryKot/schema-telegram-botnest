import type { TherapyClientSummary } from '../../../api';
import { clientDisplayName } from '../../../../../shared/src/therapy/clientInitials';
import { clientRef } from '../../../../../shared/src/utils/clientRef';
import { clientCardPath } from '../clientTabRoute';

export interface PlanAddedInfo {
  /** Заголовок подтверждения; имён нет (список не пришёл) — без них. */
  title: string;
  /** Адрес вкладки «План работы» — только когда пункт добавлен одному клиенту. */
  planPath: string | null;
}

/** Подтверждение «Добавлено в план»: кому именно и куда перейти; `ids` — клиенты, которым пункт добавлен. */
export function planAddedInfo(clients: readonly TherapyClientSummary[] | null | undefined, ids: readonly string[]): PlanAddedInfo {
  const got = (clients ?? []).filter((c) => ids.includes(String(c.telegramId)));
  const title = got.length > 0 ? `Добавлено в план: ${got.map(clientDisplayName).join(', ')}` : 'Добавлено в план';
  return { title, planPath: ids.length === 1 && got.length === 1 ? clientCardPath(clientRef(got[0]), 'plan') : null };
}
