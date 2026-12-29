// Вкладки «Справочника» и плитки «Перед сессией» — без текстов листов: их рисует и силуэт раздела.
import type { GuideSheetTarget } from './guideSheetRoute';

export type ReferenceTab = 'modes' | 'schemas' | 'needs' | 'techniques' | 'concerns' | 'path' | 'practice';

export const REFERENCE_TABS: { id: ReferenceTab; label: string }[] = [
  { id: 'modes', label: 'Режимы' },
  { id: 'schemas', label: 'Схемы' },
  { id: 'techniques', label: 'Техники' },
  { id: 'needs', label: 'Потребности' },
  { id: 'concerns', label: 'Диагнозы и темы' },
  { id: 'path', label: 'Путь терапии' },
  { id: 'practice', label: 'Для терапевта' },
];

/** Частые случаи перед сессией: название и суть карточки словами терапевта и лист, который она открывает. */
export const PREP_TILES: (GuideSheetTarget & { title: string; sub: string })[] = [
  { kind: 'note', id: 'first_session', title: 'Первая встреча', sub: 'Клиент уходит с опытом, что его услышали' },
  { kind: 'note', id: 'silent_client', title: 'Клиент молчит', sub: 'Чаще всего это Отстранённый или Избегающий Защитник' },
  { kind: 'note', id: 'angry_client', title: 'Клиент злится', sub: 'Сначала прояснить злость и признать её понятной' },
  { kind: 'note', id: 'advice_seeking', title: 'Клиент просит совета', sub: 'Просьба ещё не говорит о схеме Зависимости' },
  { kind: 'technique', id: 'chairwork', title: 'Работа со стульями', sub: 'Каждой части клиента — свой стул и голос' },
  { kind: 'phase', id: 'overview', title: 'Что дальше в терапии', sub: 'Фазы показывают направление работы' },
];
