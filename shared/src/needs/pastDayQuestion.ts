/** Вопрос про прошлый день (дооценка): «сегодня» из текста вопроса заменяется на «в тот день». */
export function pastDayQuestion(question: string): string {
  return question.replace(/ сегодня /g, ' в тот день ');
}
