/** «воскресенье, 18 октября» — дата в шапке «Сегодня» терапевта. */
export function formatGreetingDate(now: Date = new Date()): string {
  const dow = now.toLocaleDateString('ru-RU', { weekday: 'long' });
  const date = now.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  });
  return `${dow}, ${date}`;
}
