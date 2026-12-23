// Разбор одного модуля для check-dead-exports.mjs: что он объявляет, что
// реэкспортирует и что берёт у других. Только синтаксис (без type checker):
// программы четырёх пакетов разом не помещаются в память (см. eslint-храповик).
import ts from 'typescript';
import { dynamicUse, namespaceUse } from './dead-exports-dynamic.mjs';
import { referencedOutside } from './dead-exports-refs.mjs';

const has = (node, kind) => node.modifiers?.some((m) => m.kind === kind) ?? false;
const K = ts.SyntaxKind;

/** Имена, которые объявляет верхнеуровневое выражение (с деструктуризацией). */
function declaredNames(st) {
  if (ts.isVariableStatement(st)) {
    const names = [];
    const visit = (n) =>
      ts.isIdentifier(n) ? names.push(n.text) : n.elements.forEach((e) => e.name && visit(e.name));
    st.declarationList.declarations.forEach((d) => visit(d.name));
    return names;
  }
  return st.name && ts.isIdentifier(st.name) ? [st.name.text] : [];
}

/**
 * declared: имя экспорта → локальное имя; forwards: имя экспорта → {spec, name};
 * stars: спецификаторы `export *`; uses: [{spec, name}] (name '*' — весь модуль);
 * internal: локальные имена экспортов, на которые ссылается сам файл.
 */
export function parseModule(fileName, text) {
  const kind = /\.[jt]sx$/.test(fileName) ? ts.ScriptKind.TSX : undefined;
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, kind);
  const declared = new Map();
  const forwards = new Map();
  const stars = [];
  const uses = [];
  const imports = new Map(); // локальное имя → {spec, name}
  const localExports = []; // [имя экспорта, локальное имя]

  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st)) {
      const spec = st.moduleSpecifier.text;
      const clause = st.importClause;
      if (clause?.name) imports.set(clause.name.text, { spec, name: 'default' });
      const named = clause?.namedBindings;
      if (named && ts.isNamespaceImport(named)) imports.set(named.name.text, { spec, name: '*' });
      else if (named)
        for (const el of named.elements)
          imports.set(el.name.text, { spec, name: (el.propertyName ?? el.name).text });
    } else if (ts.isExportDeclaration(st)) {
      const spec = st.moduleSpecifier?.text;
      const clause = st.exportClause;
      if (!clause) stars.push(spec);
      else if (ts.isNamespaceExport(clause)) forwards.set(clause.name.text, { spec, name: '*' });
      else
        for (const el of clause.elements) {
          const from = (el.propertyName ?? el.name).text;
          if (spec) forwards.set(el.name.text, { spec, name: from });
          else localExports.push([el.name.text, from]);
        }
    } else if (ts.isExportAssignment(st)) {
      if (ts.isIdentifier(st.expression)) localExports.push(['default', st.expression.text]);
      else declared.set('default', 'default');
    } else if (ts.isImportEqualsDeclaration(st)) {
      const ref = st.moduleReference;
      if (ts.isExternalModuleReference(ref)) uses.push({ spec: ref.expression.text, name: '*' });
    } else if (has(st, K.ExportKeyword)) {
      const names = declaredNames(st);
      if (has(st, K.DefaultKeyword)) declared.set('default', names[0] ?? 'default');
      else for (const n of names) declared.set(n, n);
    }
  }

  for (const [exported, local] of localExports) {
    const imported = imports.get(local);
    if (imported) forwards.set(exported, imported);
    else declared.set(exported, local);
  }

  // Импорт считается потреблением, только если имя в файле используется: барел
  // вида `import {a}; export {a}` сам по себе экспорт живым не делает.
  for (const [local, { spec, name }] of imports) {
    if (name === '*') uses.push(...namespaceUse(sf, local).map((n) => ({ spec, name: n })));
    else if (referencedOutside(sf, local)) uses.push({ spec, name });
  }
  uses.push(...dynamicUse(sf));

  const internal = new Set([...declared.values()].filter((n) => referencedOutside(sf, n)));
  return { declared, forwards, stars, uses, internal };
}
