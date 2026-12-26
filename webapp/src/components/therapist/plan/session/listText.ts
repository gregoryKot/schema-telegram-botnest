/** «Цель фазы: понять…»: первая буква после двоеточия строчная; аббревиатуры и имена режимов не трогаем. */
export function afterColon(text: string): string {
  const [first = '', second = ''] = text.split(/\s+/);
  const word = /^\p{Lu}\p{Ll}*[,.;]?$/u.test(first);
  return word && !/^\p{Lu}/u.test(second) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}
