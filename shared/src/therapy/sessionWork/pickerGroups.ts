import type { WorkOption } from './names';

/** Группа выбора «Что делали» раскрыта: идёт поиск или её открыли. */
export function isWorkGroupExpanded(
  group: { title: string; options: WorkOption[] },
  openTitle: string | null,
  searching: boolean,
): boolean {
  return searching || openTitle === group.title;
}
