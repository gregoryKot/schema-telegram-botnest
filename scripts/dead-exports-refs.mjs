// Ссылки на локальное имя внутри файла (для check-dead-exports.mjs).
import ts from 'typescript';

/** Идентификатор-ссылка, а не имя свойства, объявления или спецификатора. */
export function isReference(id) {
  const p = id.parent;
  if (ts.isImportSpecifier(p) || ts.isImportClause(p) || ts.isNamespaceImport(p)) return false;
  if (ts.isExportSpecifier(p) || ts.isExportAssignment(p)) return false;
  if (ts.isPropertyAccessExpression(p) && p.name === id) return false;
  if (ts.isQualifiedName(p) && p.right === id) return false;
  if (ts.isBindingElement(p) && p.propertyName === id) return false;
  if (ts.isJsxAttribute(p)) return false;
  // `{ a }` — это ссылка на a; `{ a: 1 }`, `class { a() }`, `const a` — нет.
  if (ts.isShorthandPropertyAssignment(p)) return true;
  return !(p.name === id);
}

/** Верхнеуровневые куски файла без объявления самого `local`. */
function otherParts(sf, local) {
  // `const a = 1, b = a` — выбрасывается только декларатор `a`, не всё выражение.
  return sf.statements.flatMap((st) =>
    ts.isVariableStatement(st)
      ? st.declarationList.declarations.filter(
          (d) => !(ts.isIdentifier(d.name) && d.name.text === local),
        )
      : st.name?.text === local
        ? []
        : [st],
  );
}

/** Все ссылки на `local`; собственное объявление (рекурсия) не считается. */
export function references(sf, local) {
  const found = [];
  const visit = (n) => {
    if (ts.isIdentifier(n) && n.text === local && isReference(n)) found.push(n);
    ts.forEachChild(n, visit);
  };
  otherParts(sf, local).forEach(visit);
  return found;
}

export const referencedOutside = (sf, local) => references(sf, local).length > 0;
