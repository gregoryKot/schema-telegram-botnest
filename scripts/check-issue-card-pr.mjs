#!/usr/bin/env node
// Одна карточка issue — один открытый PR (process.md, «взято»): описание PR несёт строку
// «Карточка: #<issue> <метка>». Красный, если ту же карточку называет открытый PR с меньшим
// номером. Поезд merge-train/* не проверяется; сбой сети — предупреждение. Тест — issue-card-pr.spec.ts.
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const CARD = /Карточка:\s*#(\d+)\s+([^\s,;.)»]+)/gi;

/** Карточки из описания PR: ['1840 П2', …]. */
export function cardRefs(body) {
  return [...new Set([...String(body ?? '').matchAll(CARD)].map((m) => `${m[1]} ${m[2].toUpperCase()}`))];
}

/** Открытые PR старше `self` с общей карточкой: [{ number, cards }]. */
export function cardClashes(self, others) {
  const mine = new Set(cardRefs(self.body));
  return others
    .filter((o) => o.number < self.number)
    .map((o) => ({ number: o.number, cards: cardRefs(o.body).filter((c) => mine.has(c)) }))
    .filter((o) => o.cards.length);
}

const isTrain = (pr) => String(pr?.head?.ref).startsWith('merge-train/');
const show = (c) => c.replace(/^(\d+) /, '#$1 ');

async function main() {
  let pr;
  try {
    pr = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? '', 'utf8'))?.pull_request;
  } catch {
    pr = null;
  }
  if (!pr) return console.log('✓ карточка — один PR: нет события PR, проверять нечего.');
  if (isTrain(pr)) return console.log('✓ карточка — один PR: поезд очереди мержа не проверяется.');
  const api = process.env.GITHUB_API_URL ?? 'https://api.github.com';
  const headers = { accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const url = `${api}/repos/${process.env.GITHUB_REPOSITORY}/pulls?state=open&per_page=100`;
    const r = await fetch(url, { headers });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const open = (await r.json()).filter((o) => !isTrain(o));
    // Описание из списка свежее события: правка описания CI не перезапускает.
    const self = open.find((o) => o.number === pr.number) ?? pr;
    const mine = cardRefs(self.body);
    if (!mine.length) return console.log('✓ карточка — один PR: в описании нет строки «Карточка: #<issue> <метка>».');
    const clashes = cardClashes({ number: pr.number, body: self.body }, open);
    if (!clashes.length) return console.log(`✓ карточка — один PR: ${mine.map(show).join(', ')} — других открытых PR нет.`);
    for (const c of clashes) console.error(`✗ карточка ${c.cards.map(show).join(', ')} уже в открытом PR #${c.number}: одна карточка — один PR.`);
    console.error('Что делать: сверь отметку «взято» в чек-листе issue; дубль закрой, работу перенеси в старший PR.');
    process.exitCode = 1;
  } catch (err) {
    console.log(`::warning::карточка — один PR: GitHub API недоступен (${err.message}), проверка пропущена.`);
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
