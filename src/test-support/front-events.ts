// Разбор отправки событий фронтом для сверок аналитики (правило №8): литералы и константы *_EVENT(S).
import { readFileSync } from 'fs';
import { join, relative } from 'path';
import { collectSourceFiles } from '../security/collect-source-files';

/** Путь → исходник; тестовые файлы сюда не попадают. */
export type FrontSources = Record<string, string>;

export interface SentEvent {
  name: string;
  file: string;
  /** Имя константы (`X_EVENT`, `X_EVENTS.key`); нет — отправлено литералом. */
  constant?: string;
  /** Анонимный путь trackPublicEvent. */
  isPublic: boolean;
}

export const FRONT_DIRS = ['webapp/src', 'shared/src', 'game/src'];

export function readFrontSources(root: string): FrontSources {
  const out: FrontSources = {};
  for (const dir of FRONT_DIRS)
    for (const f of collectSourceFiles(join(root, dir), {
      extensions: ['.ts', '.tsx'],
    }))
      out[relative(root, f)] = readFileSync(f, 'utf8');
  return out;
}

const stripComments = (src: string) =>
  src
    .replace(/(^|[\s{(])\/\*[\s\S]*?\*\//g, '$1')
    .replace(/(^|\s)\/\/.*$/gm, '$1');

// Только имена аналитики (snake_case): DOM-события вроде 'ysq-result' — не они.
const NAME = `['"]([a-z][a-z0-9_]*)['"]`;

/** Константы событий: `X_EVENT` и ключи объектов `X_EVENTS` → имя события. */
export function eventConstants(files: FrontSources): Map<string, string> {
  const out = new Map<string, string>();
  const single = new RegExp(`export const (\\w+_EVENT)\\s*=\\s*${NAME}`, 'g');
  const pair = new RegExp(`(\\w+):\\s*${NAME}`, 'g');
  for (const src of Object.values(files).map(stripComments)) {
    for (const m of src.matchAll(single)) out.set(m[1], m[2]);
    for (const m of src.matchAll(
      /export const (\w+_EVENTS)\s*=\s*\{([^}]*)\}\s*as const/g,
    ))
      for (const p of m[2].matchAll(pair)) out.set(`${m[1]}.${p[1]}`, p[2]);
  }
  return out;
}

// Литерал — любой: 'homeTile' в trackEvent тоже отправка, его отсеет allow-list.
const SEND = new RegExp(
  `\\btrack(Public)?(Event)?\\(\\s*(?:['"]([^'"\\n]*)['"]|(\\w+_EVENT\\b|\\w+_EVENTS\\.\\w+))`,
  'g',
);

/** Вызовы track(…)/trackEvent(…)/trackPublicEvent(…) с литералом или константой. */
function scan(files: FrontSources) {
  const constants = eventConstants(files);
  const known = new Set(constants.values());
  const sent: SentEvent[] = [];
  const unresolved: string[] = [];
  for (const [file, src] of Object.entries(files))
    for (const m of stripComments(src).matchAll(SEND)) {
      const [, pub, full, literal, constant] = m;
      const name = literal ?? constants.get(constant);
      // Литерал в локальном track(…) — действие карточки, а не имя события, если такой константы нет.
      if (literal !== undefined && !full && !known.has(literal)) continue;
      // Константа без разобранного имени (не snake_case, `: string`) — сверить нечего.
      if (name === undefined) unresolved.push(`${file}: ${constant}`);
      else sent.push({ name, file, constant, isPublic: Boolean(pub) });
    }
  return { constants, sent, unresolved };
}

export const sentEvents = (files: FrontSources): SentEvent[] =>
  scan(files).sent;

/** Нарушения: литерал вместо константы, константа без отправки и неразобранная. */
export function constantProblems(files: FrontSources) {
  const { constants, sent, unresolved } = scan(files);
  const withConstant = new Set(constants.values());
  const used = new Set(sent.map((s) => s.constant));
  return {
    literal: sent
      .filter((s) => !s.constant && withConstant.has(s.name))
      .map((s) => `${s.file}: ${s.name}`),
    unused: [...constants.keys()].filter((c) => !used.has(c)),
    unresolved,
  };
}
