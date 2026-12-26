// Что взять на сессию, когда лист пустеет: сначала намеченные пункты фазы, потом первые дела и техники шаблона.
// Только считает; записывает вызывающий — внутри действия человека (сборка, переход фазы, «×», заметка).
import { planItemAddress } from '../plan/planAddress';
import type { PlanItem } from '../plan/planItem';
import type { PathSeedItem } from './pathCreateBody';
import type { PathTemplatePhase } from './templates';

/** Намеченный пункт, который ставится на сессию, или новое дело, которого в плане ещё нет. */
export type SessionPick =
  { kind: 'item'; item: PlanItem } | { kind: 'new'; seed: PathSeedItem };

export interface SessionFillInput {
  /** Идущая фаза пути; null — вне фаз. */
  phaseId: number | null;
  /** Фаза шаблона; своя фаза — null. */
  tpl: PathTemplatePhase | null;
  /** Весь план клиента: что уже есть, повторно не предлагается. */
  items: readonly PlanItem[];
  /** Название статьи справочника по адресу; нет текстов — техника не предлагается. */
  titleOf: (address: string) => string | null;
}

const articleOf = (address: string) => address.split('/')[0];

/** Все кандидаты по порядку. Давно не тронутый намеченный пункт идёт раньше только что убранного. */
export function sessionCandidates({
  phaseId,
  tpl,
  items,
  titleOf,
}: SessionFillInput): SessionPick[] {
  const planned = items
    .filter((i) => i.phaseId === phaseId && i.status === 'planned')
    .sort(
      (a, b) =>
        Number(b.rubric === 'safety') - Number(a.rubric === 'safety') ||
        a.updatedAt.localeCompare(b.updatedAt) ||
        a.position - b.position ||
        a.id - b.id,
    );
  const taken = new Set(
    items.flatMap((i) => {
      const address = planItemAddress(i);
      return [i.text, ...(address ? [articleOf(address)] : [])];
    }),
  );
  const fresh: PathSeedItem[] = [];
  const offer = (text: string, address?: string) => {
    const keys = [text, ...(address ? [articleOf(address)] : [])];
    if (keys.some((k) => taken.has(k))) return;
    keys.forEach((k) => taken.add(k));
    fresh.push({ rubric: 'session', text, sourceAddress: address });
  };
  for (const f of tpl?.first ?? []) offer(f.text, f.address);
  for (const address of tpl?.recommended ?? []) {
    if (!address.startsWith('technique:')) continue;
    const title = titleOf(address);
    if (title) offer(title, address);
  }
  return [
    ...planned.map((item): SessionPick => ({ kind: 'item', item })),
    ...fresh.map((seed): SessionPick => ({ kind: 'new', seed })),
  ];
}

/** Следующие `count` дел; `exclude` — id пункта, только что убранного с сессии. */
export function fillSession(
  input: SessionFillInput,
  count = 2,
  exclude?: number,
): SessionPick[] {
  return sessionCandidates(input)
    .filter((p) => p.kind !== 'item' || p.item.id !== exclude)
    .slice(0, Math.min(3, Math.max(0, count)));
}
