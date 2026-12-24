// Хелперы главной «Сегодня»: приветствие и маркер состояния задания.
// Название задания — resolveTaskDisplayText из shared/src/tasks/taskTitle.

/** «Привет, Анна» / «Привет» без имени. Без времени суток: одинаково для обеих форм обращения. */
export function homeGreeting(firstName: string): string {
  return firstName ? `Привет, ${firstName}` : 'Привет';
}
