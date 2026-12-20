// Тексты «Справочника» и плоские реестры — под своим потолком (правило №10).
// Абзац в данных — не сложность кода, а построчный храповик выдавливал такие
// файлы в файлы-продолжения: запись собиралась из 3–6 кусков, реестр техник —
// из спутников по книгам. Файл из EXEMPT_DATA_ZONES, где только данные,
// судится потолком DATA_FILE_LIMIT и в бейслайн не пишется; файл зоны с
// логикой остаётся под обычным храповиком. Тест —
// src/test-support/gates/file-size-data-files.spec.ts.
import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { join } from 'path';

export const DATA_FILE_LIMIT = 600;

// Где живут чистые данные. Образец и контрольный образец каждой зоны — в тесте
// (правило №15): обычный код рядом обязан остаться под храповиком.
export const EXEMPT_DATA_ZONES = [
  // тексты «Справочника»: записи, техники, заметки «Для терапевта», реестры id
  /^shared\/src\/schemaTherapy\/guide\/.+\.ts$/,
  // ключи знаков техник (webapp рисует их в art/TechniqueSigns*.tsx)
  /^shared\/src\/theme\/techniqueSignKeys\w*\.ts$/,
  // ключи полей техник «Что делали» (серверная копия session-work.ts)
  /^src\/therapy\/session-work-technique-keys[\w-]*\.ts$/,
  // знак листа каждой техники: id → ключ рисунка
  /^webapp\/src\/components\/art\/\w*[tT]echniqueSigns?\.ts$/,
];

// Что делает файл кодом, а не данными: ветвление, цикл, мутация, колбэк.
// Вызов строителя с литералами (`tr('ты', 'вы')`, `voice(tr)`) — данные.
function logicKinds(ts) {
  const K = ts.SyntaxKind;
  return new Map([
    [K.IfStatement, 'if'],
    [K.SwitchStatement, 'switch'],
    [K.ConditionalExpression, 'тернарный оператор'],
    [K.ForStatement, 'for'],
    [K.ForInStatement, 'for…in'],
    [K.ForOfStatement, 'for…of'],
    [K.WhileStatement, 'while'],
    [K.DoStatement, 'do…while'],
    [K.TryStatement, 'try'],
    [K.ThrowStatement, 'throw'],
    [K.ClassDeclaration, 'class'],
    [K.ClassExpression, 'class'],
  ]);
}
const SHORT_CIRCUIT = new Set(['&&', '||', '??']);

function describeLogic(ts, kinds, node) {
  const K = ts.SyntaxKind;
  if (kinds.has(node.kind)) return kinds.get(node.kind);
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    const text = ts.tokenToString(op);
    if (SHORT_CIRCUIT.has(text)) return `оператор ${text}`;
    if (op >= K.FirstAssignment && op <= K.LastAssignment)
      return `присваивание ${text}`;
  }
  const unary =
    ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node);
  if (
    unary &&
    (node.operator === K.PlusPlusToken || node.operator === K.MinusMinusToken)
  )
    return ts.tokenToString(node.operator);
  const callback = (a) => ts.isArrowFunction(a) || ts.isFunctionExpression(a);
  if (ts.isCallExpression(node) && node.arguments.some(callback))
    return 'колбэк в вызове';
  return null;
}

/** Первая конструкция логики — «стр. N: что»; null — в файле только данные. */
function findLogic(ts, path, text) {
  const kind = path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(
    path,
    text,
    ts.ScriptTarget.Latest,
    true,
    kind,
  );
  const kinds = logicKinds(ts);
  let hit = null;
  const visit = (node) => {
    if (hit) return;
    const what = describeLogic(ts, kinds, node);
    if (what) {
      const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
      hit = `стр. ${line}: ${what}`;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hit;
}

// В джобе train-baselines (merge-queue.yml) стоит только webapp/node_modules.
function loadTypescript(root) {
  const packages = [
    'package.json',
    'webapp/package.json',
    'shared/package.json',
  ];
  for (const pkg of packages) {
    try {
      return createRequire(join(root, pkg))('typescript');
    } catch {
      // пакет без node_modules — пробуем следующий
    }
  }
  console.error('❌ файл-храповик: нет typescript для разбора данных (npm ci)');
  process.exit(2);
}

/** Делит размеры файлов: code — под храповиком, data — файлы зон без логики.
 *  why(f) — чем файл зоны оказался кодом, для отчёта. typescript грузится, лишь
 *  когда есть файл зоны: песочницам тестов без справочника он не нужен. */
export function splitDataFiles(root, sizes) {
  const code = { ...sizes };
  const data = {};
  const logic = new Map();
  const inZone = Object.keys(sizes).filter((f) =>
    EXEMPT_DATA_ZONES.some((re) => re.test(f)),
  );
  const ts = inZone.length ? loadTypescript(root) : null;
  for (const f of inZone) {
    const hit = findLogic(ts, f, readFileSync(join(root, f), 'utf8'));
    if (hit) {
      logic.set(f, hit);
    } else {
      data[f] = code[f];
      delete code[f];
    }
  }
  const why = (f) =>
    logic.has(f)
      ? ` — ${logic.get(f)}; без логики потолок ${DATA_FILE_LIMIT}`
      : '';
  return { code, data, why };
}
