// Лист справочника «для клиента» (#1856): guide_client_context_open, meta { from, kind } — откуда открыли и что именно.
// Клиента и записи в событии нет. Парный список фронта — shared/src/share/analyticsCabinetGuide.ts. Строка в /stats — src/bot/guide-client-context-metrics.ts.
//   from: concept — строка блока «В справочнике» во вкладке «Концептуализация»; guide_clients — клиент, найденный по имени в справочнике.
//   kind: mode / schema — открыт лист режима или схемы клиента; all — «Весь справочник для …».
// prettier-ignore
export const GUIDE_CLIENT_CONTEXT_FROM = ['concept', 'guide_clients'] as const;
// prettier-ignore
export const GUIDE_CLIENT_CONTEXT_KINDS = ['mode', 'schema', 'all'] as const;

export function sanitizeGuideClientContext(
  meta: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const { from, kind } = meta;
  const ok = (list: readonly string[], v: unknown) =>
    typeof v === 'string' && list.includes(v);
  return ok(GUIDE_CLIENT_CONTEXT_FROM, from) &&
    ok(GUIDE_CLIENT_CONTEXT_KINDS, kind)
    ? { from, kind }
    : undefined;
}
