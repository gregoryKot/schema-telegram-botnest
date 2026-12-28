// Значение ключа в TS/TSX для гейтов вида: общий разбор check-type-roles и check-style-book.

// Перенос кончает значение, если тернарник или оператор не продолжается (так переносит prettier).
const endsAt = (src, from, i) => /[^?:|&\s]\s*$/.test(src.slice(from, i)) && !/^\s*[?:|&]/.test(src.slice(i));

/** Значение с позиции `from`: до `,`, `;`, `}` или конца выражения вне скобок и кавычек. */
export function readValue(src, from) {
  let depth = 0;
  let quote = null;
  let i = from;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '(' || c === '{' || c === '[') depth++;
    else if (depth > 0 && (c === ')' || c === '}' || c === ']')) depth--;
    else if (depth === 0 && (c === ',' || c === ';' || c === '}' || (c === '\n' && endsAt(src, from, i)))) break;
  }
  return src.slice(from, i).trim();
}
