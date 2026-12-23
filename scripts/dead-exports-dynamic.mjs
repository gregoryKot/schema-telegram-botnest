// Какие имена берут `import * as ns`, `import()`, `require()` и `typeof import()`
// (для check-dead-exports.mjs). Непонятная форма = весь модуль ('*'): лучше
// пропустить мёртвое, чем объявить мёртвым живое.
import ts from 'typescript';
import { references } from './dead-exports-refs.mjs';

const REQUIRE_LIKE = new Set(['requireActual', 'requireMock', 'importActual', 'importMock']);

/** `ns.a`, `ns['a']`, `ns.T` → имена; ns ушёл куда-то целиком → ['*']. */
export function namespaceUse(sf, local) {
  const names = [];
  for (const id of references(sf, local)) {
    const p = id.parent;
    if (ts.isPropertyAccessExpression(p) && p.expression === id) names.push(p.name.text);
    else if (ts.isQualifiedName(p) && p.left === id) names.push(p.right.text);
    else if (ts.isElementAccessExpression(p) && ts.isStringLiteral(p.argumentExpression))
      names.push(p.argumentExpression.text);
    else return ['*'];
  }
  return names;
}

function fromPattern(sf, binding) {
  if (ts.isIdentifier(binding)) return namespaceUse(sf, binding.text);
  if (!ts.isObjectBindingPattern(binding) || binding.elements.some((e) => e.dotDotDotToken))
    return ['*'];
  return binding.elements.map((e) => (e.propertyName ?? e.name).text ?? '*');
}

/** `lazy(() => import(..))` без `.then`: React берёт только default. */
function isLazyLoader(arrow, body) {
  if (!ts.isArrowFunction(arrow) || arrow.body !== body) return false;
  const outer = arrow.parent;
  if (!ts.isCallExpression(outer)) return false;
  const fn = outer.expression;
  return (ts.isPropertyAccessExpression(fn) ? fn.name : fn).text === 'lazy';
}

/** Что берут из результата вызова `import(..)` / `require(..)`. */
function fromCall(sf, call) {
  let node = call;
  while (
    ts.isAwaitExpression(node.parent) ||
    ts.isParenthesizedExpression(node.parent) ||
    ts.isAsExpression(node.parent)
  )
    node = node.parent;
  const p = node.parent;
  if (isLazyLoader(p, node)) return ['default'];
  if (ts.isPropertyAccessExpression(p) && p.expression === node) {
    if (p.name.text !== 'then') return [p.name.text];
    const cb = ts.isCallExpression(p.parent) ? p.parent.arguments[0] : undefined;
    const param = cb && ts.isFunctionLike(cb) ? cb.parameters[0] : undefined;
    return param ? fromPattern(sf, param.name) : ['*'];
  }
  if (ts.isVariableDeclaration(p) && p.initializer === node) return fromPattern(sf, p.name);
  return ['*'];
}

function moduleCall(node) {
  if (!ts.isCallExpression(node)) return null;
  const [arg] = node.arguments;
  if (!arg || !ts.isStringLiteralLike(arg)) return null;
  const fn = node.expression;
  const loads =
    fn.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(fn) && fn.text === 'require') ||
    (ts.isPropertyAccessExpression(fn) && REQUIRE_LIKE.has(fn.name.text));
  return loads ? arg.text : null;
}

export function dynamicUse(sf) {
  const uses = [];
  const visit = (node) => {
    const spec = moduleCall(node);
    if (spec !== null) for (const name of fromCall(sf, node)) uses.push({ spec, name });
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      let q = node.qualifier;
      while (q && ts.isQualifiedName(q)) q = q.left;
      uses.push({ spec: node.argument.literal.text, name: q ? q.text : '*' });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return uses;
}
