#!/usr/bin/env node
// Повторный сигнал Amvera: смок прода увидел, что образ отстал от ветки
// production, — значит Amvera не получила или потеряла вебхук пуша (в её
// «Контроле версий» нет записи о выкатке, инцидент 2026-12-09). GitHub
// неудачную доставку не повторяет, поэтому смок пушит в production коммит с
// тем же деревом: новый push-вебхук, Amvera делает pull и собирает.
//
// Чистое решение «слать ли сигнал» (тест — gates/amvera-nudge.spec.ts):
// не чаще раза в NUDGE_EVERY_MIN, чтобы при лежащей Amvera смок не пушил на
// каждом тике. Отставание при этом остаётся красным и будит alarm.
//
//   node scripts/amvera-nudge.mjs --head-subject=<тема HEAD production>
//     --head-at=<ISO время коммита HEAD> [--now=<ISO>]
// stdout: `nudge` или `skip: <причина>`; exit 1 — битый ввод.
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const NUDGE_SUBJECT = 'Повторный сигнал Amvera';
export const NUDGE_EVERY_MIN = 180;

export function decideNudge({ headSubject, headAt, now }) {
  const head = new Date(String(headAt ?? '').trim());
  const at = new Date(String(now ?? '').trim());
  if (Number.isNaN(head.getTime()) || Number.isNaN(at.getTime())) {
    return {
      ok: false,
      message: `не удалось разобрать время: --head-at="${headAt ?? ''}" --now="${now ?? ''}"`,
    };
  }
  const sinceMin = (at.getTime() - head.getTime()) / 60_000;
  if (
    String(headSubject ?? '').startsWith(NUDGE_SUBJECT) &&
    sinceMin < NUDGE_EVERY_MIN
  ) {
    return {
      ok: true,
      nudge: false,
      message: `skip: прошлый сигнал ${Math.round(sinceMin)} мин назад, повтор не раньше ${NUDGE_EVERY_MIN} мин`,
    };
  }
  return { ok: true, nudge: true, message: 'nudge' };
}

function argValue(name) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((a) => a.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
}

function main() {
  const result = decideNudge({
    headSubject: argValue('head-subject'),
    headAt: argValue('head-at'),
    now: argValue('now') ?? new Date().toISOString(),
  });
  if (!result.ok) {
    console.error(result.message);
    process.exit(1);
  }
  console.log(result.message);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
