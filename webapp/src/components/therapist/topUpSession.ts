// После заметки с отметками лист ближайшей сессии добирается до двух открытых дел (тот же набор, что на плане).
import { api, type UserId } from '../../api';
import { loadGuide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { fillSession } from '../../../../shared/src/therapy/path/fillSession';
import { buildPathTemplates } from '../../../../shared/src/therapy/path/templates';
import type { Tr } from '../../../../shared/src/schemaTherapy/guide/types';
import { buildPathView } from './plan/path/pathView';
import { titleOfAddress } from './plan/session/boardModel';
import { fillInput } from './plan/session/fillInput';
import { reportSessionPlan } from './sessionPlanLoad';
import { bringPick, saveNewPlanItem, savePlanStatus } from './plan/planWrites';

const OPEN_AFTER_NOTE = 2;

export async function topUpSession(clientId: UserId, tr: Tr): Promise<void> {
  const [items, { path }] = await Promise.all([api.getTherapyPlan(clientId), api.getTherapyPath(clientId)]);
  const room = OPEN_AFTER_NOTE - items.filter((i) => i.status === 'active').length;
  if (!path || room <= 0) return;
  const texts = await loadGuide().catch((e: unknown) => {
    reportSessionPlan('session guide load failed', e); // без текстов справочника — без техник
    return null;
  });
  const view = buildPathView(path, items, buildPathTemplates(tr));
  const row = view.rows[view.openIndex] ?? null;
  for (const pick of fillSession(fillInput(row, items, titleOfAddress({ texts, tr })), room))
    await bringPick(pick, row?.phase.id ?? null, savePlanStatus, (...args) => saveNewPlanItem(clientId, ...args));
}
