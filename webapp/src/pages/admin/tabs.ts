export type Tab = 'analytics' | 'booking' | 'articles' | 'photo' | 'healthyAdult' | 'style';
export const TABS: { id: Tab; label: string }[] = [
  { id: 'analytics', label: 'Аналитика' }, { id: 'booking', label: 'Запись' }, { id: 'articles', label: 'Статьи' },
  { id: 'photo', label: 'Фото' }, { id: 'healthyAdult', label: 'Канал ЗВ' }, { id: 'style', label: 'Стиль' },
];
