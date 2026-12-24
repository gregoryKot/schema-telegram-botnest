// Лист справочника «для клиента» (#1856): guide_client_context_open, meta { from, kind } — откуда открыли и что именно.
// Клиента и записи в событии нет. Парный список фронта — shared/src/share/analyticsCabinetGuide.ts. Строка в /stats — src/stats/guide-client-context-metrics.ts.
//   from: concept — строка блока «В справочнике» во вкладке «Концептуализация»; guide_clients — клиент, найденный по имени в справочнике; plan_advice — строка блока «Справочник советует» во вкладке «План работы»; card_term — имя сущности в карточке клиента.
//   kind: need / technique — лист потребности или техники; mode / schema / concern / note — открыт лист режима, схемы, запроса клиента или заметки «Для терапевта» про его режим или схему; all — «Весь справочник для …».
// prettier-ignore
export const GUIDE_CLIENT_CONTEXT_FROM = ['concept', 'guide_clients', 'plan_advice', 'card_term'] as const;
// prettier-ignore
export const GUIDE_CLIENT_CONTEXT_KINDS = ['mode', 'schema', 'concern', 'note', 'all', 'need', 'technique'] as const;

// Событие guide_concept_add: запись листа справочника дописана в концептуализацию клиента (#1856);
// guide_concept_remove — снята оттуда же («Убрать из концептуализации»), meta и списки те же.
//   from: badge — кнопка в плашке «Для клиента»; clients_block — «Добавить клиенту» в блоке «У клиентов»; card — плашка листа в карточке клиента. kind — вид записи.
// prettier-ignore
export const GUIDE_CONCEPT_ADD_FROM = ['badge', 'clients_block', 'card'] as const;
// prettier-ignore
export const GUIDE_CONCEPT_ADD_KINDS = ['mode', 'schema', 'concern'] as const;

/** guide_client_context_open, guide_concept_add и guide_concept_remove (по имени события): from и kind из своих списков, остальное отбрасывается. */
export function sanitizeGuideClientContext(
  meta: Record<string, unknown>,
  name = 'guide_client_context_open',
): Record<string, unknown> | undefined {
  const { from, kind } = meta;
  const add = name === 'guide_concept_add' || name === 'guide_concept_remove';
  const ok = (list: readonly string[], v: unknown) =>
    typeof v === 'string' && list.includes(v);
  return ok(add ? GUIDE_CONCEPT_ADD_FROM : GUIDE_CLIENT_CONTEXT_FROM, from) &&
    ok(add ? GUIDE_CONCEPT_ADD_KINDS : GUIDE_CLIENT_CONTEXT_KINDS, kind)
    ? { from, kind }
    : undefined;
}
