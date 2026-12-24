// Экранирование строки для new RegExp — одна копия на гейты.
export const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
