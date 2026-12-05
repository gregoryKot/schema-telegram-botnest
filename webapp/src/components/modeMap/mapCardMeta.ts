import { momentDayLabel } from '../../../../shared/src/utils/momentDate';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';

/** «сохранено 27 ноя · 6 фигур»: день последней правки у того, кто смотрит, и число фигур на карте. */
export function mapCardMeta(updatedAt: string, count: number): string {
  const day = momentDayLabel(updatedAt).toLowerCase();
  const figures = `${count} ${pluralRu(count, 'фигура', 'фигуры', 'фигур')}`;
  return day ? `сохранено ${day} · ${figures}` : figures;
}

/** «изменена 27 ноя»; день не разобрать — подписи нет (выдумывать дату нельзя). */
export function mapEditedLabel(updatedAt: string): string {
  const day = momentDayLabel(updatedAt).toLowerCase();
  return day ? `изменена ${day}` : '';
}
