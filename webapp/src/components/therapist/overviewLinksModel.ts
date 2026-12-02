import { pluralRu } from '../../../../shared/src/utils/pluralRu';

export interface OverviewLinkRow { text: string; link: string }

/** Строка «План работы» на «Обзоре»: пункты без снятых; плана нет — приглашение; не загрузился — только переход. */
export function planLinkRow(items: readonly { status: string }[] | null, failed: boolean): OverviewLinkRow | null {
  if (failed) return { text: 'План работы', link: 'Открыть план →' };
  if (items === null) return null;
  const live = items.filter(i => i.status !== 'dropped');
  if (live.length === 0) return { text: 'Плана работы пока нет', link: 'Составить план →' };
  const active = live.filter(i => i.status === 'active').length;
  const text = `В плане ${live.length} ${pluralRu(live.length, 'пункт', 'пункта', 'пунктов')}`;
  return { text: active > 0 ? `${text}, в работе ${active}` : text, link: 'Открыть план →' };
}

/** Строка «Графические карты»: только если карты есть (нет данных или сбой — строки нет). */
export function mapsLinkRow(count: number | null): OverviewLinkRow | null {
  if (!count) return null;
  return { text: `${count} ${pluralRu(count, 'карта', 'карты', 'карт')} режимов`, link: 'Открыть карты →' };
}
