// Гейт «у каждого диалога есть имя» (WCAG 4.1.2): разбор JSX всего сайта и shared/. Диалог — элемент с
// role="dialog"/"alertdialog" или спредом результата useDialogA11y(); имя — aria-label / aria-labelledby.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(__dirname, '../../..');
/** Имя приходит внутри спреда: тип пропа `dialog` у SsSheet требует aria-label. */
const TYPED_SPREADS = new Set(['webapp/src/components/schemaSheets/SsSheet.tsx']);

const walk = (dir: string): string[] => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(`${dir}/${e.name}`) : /(?<!\.test)\.tsx$/.test(e.name) ? [`${dir}/${e.name}`] : []);

export function namelessDialogs(src: string): number[] {
  const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const fromHook = new Set<string>();
  const lines: number[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isCallExpression(node.initializer)
      && node.initializer.expression.getText() === 'useDialogA11y') fromHook.add(node.name.getText());
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const props = node.attributes.properties;
      const attrs = props.filter(ts.isJsxAttribute);
      const isDialog = attrs.some((a) => a.name.getText() === 'role' && /^"(alert)?dialog"$/.test(a.initializer?.getText() ?? ''))
        || props.some((p) => ts.isJsxSpreadAttribute(p) && fromHook.has(p.expression.getText()));
      if (isDialog && !attrs.some((a) => /^aria-label(ledby)?$/.test(a.name.getText()))) {
        lines.push(sf.getLineAndCharacterOfPosition(node.getStart()).line + 1);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return lines;
}

describe('имена диалогов', () => {
  it('разбор видит безымянный диалог и пропускает названный', () => {
    expect(namelessDialogs('const a = useDialogA11y(); const x = <div {...a} />;')).toEqual([1]);
    expect(namelessDialogs('const x = <div role="dialog" />;')).toEqual([1]);
    expect(namelessDialogs('const a = useDialogA11y(); const x = <div {...a} aria-label="Окно" />;')).toEqual([]);
  });

  it('безымянных диалогов на сайте нет', () => {
    const bad = [...walk('webapp/src'), ...walk('shared/src')]
      .filter((f) => !TYPED_SPREADS.has(f))
      .flatMap((f) => namelessDialogs(readFileSync(join(ROOT, f), 'utf8')).map((l) => `${f}:${l}`));
    expect(bad).toEqual([]);
  });
});
