// Переименование при импорте не выводит из-под гейта: `import { Throttle as Limit }`
// → `@Limit(` читается как `@Throttle(`, `<Screen` — как `<ExScreen`.
export function unalias(src, names) {
  let out = src;
  for (const [, list] of src.matchAll(/\bimport\s*\{([^}]*)\}\s*from\b/g)) {
    for (const [, name, alias] of list.matchAll(/([\w$]+)\s+as\s+([\w$]+)/g)) {
      if (names.includes(name)) out = out.replace(new RegExp(`(?<=@|</?)${alias}(?![\\w$])`, 'g'), name);
    }
  }
  return out;
}
