// Примитивы разбора исходника для check-history-sheet.mjs: строки, парные скобки, номер строки.

/** Индекс символа после строкового литерала, начатого в i (кавычка в src[i]). */
export function skipString(src, i) {
  const quote = src[i];
  for (let j = i + 1; j < src.length; j += 1) {
    if (src[j] === '\\') j += 1;
    else if (src[j] === quote) return j;
  }
  return src.length - 1;
}

/** Индекс `}`, парной `{` в openIndex; -1, если не закрыта. */
export function matchBrace(src, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < src.length; i += 1) {
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') i = skipString(src, i);
    else if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Индекс ближайшей незакрытой `{` слева от pos; -1, если её нет. */
export function enclosingOpenBrace(src, pos) {
  let depth = 0;
  for (let i = pos - 1; i >= 0; i -= 1) {
    if (src[i] === '}') depth += 1;
    else if (src[i] === '{') {
      if (depth === 0) return i;
      depth -= 1;
    }
  }
  return -1;
}

export function lineAt(src, index) {
  return src.slice(0, index).split('\n').length;
}
