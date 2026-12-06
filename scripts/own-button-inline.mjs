// Инлайн-половина check-own-button: `<button style={{…}}>` с фоном и скруглением в .tsx —
// та же своя кнопка, что CSS-правило. Стиль через константу (`style={x}`) не видит.

/** Конец JSX-тега с позиции `<`: `>` вне `{…}` и кавычек атрибута. */
function tagEnd(src, from) {
  let depth = 0;
  let quote = null;
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '>' && depth === 0) return i;
  }
  return src.length;
}

const hasFill = (obj) => /(^|[\s,{])background(Color)?\s*:/.test(obj);
const hasRadius = (obj) => /(^|[\s,{])borderRadius\s*:/.test(obj);

/** Попадания файла: [{ line, selector }] — selector для отчёта, `<button style>`. */
export function findInlineOwnButtons(src) {
  const hits = [];
  for (const m of src.matchAll(/<button\b/g)) {
    const tag = src.slice(m.index, tagEnd(src, m.index + 1) + 1);
    const style = tag.match(/\bstyle=\{\{([\s\S]*)\}\}/);
    if (style && hasFill(style[1]) && hasRadius(style[1]))
      hits.push({ line: src.slice(0, m.index).split('\n').length, selector: '<button style={{…}}>' });
  }
  return hits;
}
