/** Подставляет цену в ответ FAQ вместо {PRICE}. Предоплаты нет ни в одной валюте (решение владельца 2026-12-03). */
export function faqAnswer(answer: string, price: string): string {
  return answer.replace('{PRICE}', price);
}
