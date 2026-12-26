/** «До перехода осталось одно: копинг на сессии слабеет. Что повторим?» */
export function repeatLead(criteria: number, open: readonly string[]): string {
  if (criteria === 0) return 'Что повторим?';
  if (open.length === 0) return 'Всё отмечено, можно переходить. Что повторим?';
  if (open.length === 1) return `До перехода осталось одно: ${open[0].charAt(0).toLowerCase()}${open[0].slice(1)}. Что повторим?`;
  return `До перехода осталось ${open.length}. Что повторим?`;
}
