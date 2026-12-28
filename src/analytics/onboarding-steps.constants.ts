// Шаги первого входа (meta.step для onboarding_step), в порядке воронки: увидел экран,
// выбрал «ты/вы», нажал «Начать». Парный тип — shared/src/share/analytics.ts.
// Отдельным файлом — правило №10.
export const ONBOARDING_STEPS = ['first_screen', 'first_form', 'done'] as const;
