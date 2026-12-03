import type { WorkOption } from './names';

/** Группа выбора «Что делали» раскрыта: идёт поиск, её открыли или в ней один пункт (тогда без заголовка). */
export function isWorkGroupExpanded(
  group: { title: string; options: WorkOption[] },
  openTitle: string | null,
  searching: boolean,
): boolean {
  return searching || openTitle === group.title || group.options.length === 1;
}
