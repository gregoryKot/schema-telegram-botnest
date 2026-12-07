#!/usr/bin/env node
// Одна книга — один открытый PR (скилл book-to-guide, правило №1а): книга — это карта
// `docs/guide-sources/<метка>.md`, которую правит PR с пачками. Красный, если ту же карту
// правит открытый PR с меньшим номером. Поезд очереди (merge-train/*) не проверяется — он
// сумма пассажиров. Сеть упала — предупреждение, не красный. Тест — book-pr-topic.spec.ts.
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const SOURCES = /^docs\/guide-sources\/(.+)\.md$/;

/** Метки книг, чьи карты правит PR (README папки — не книга). */
export function bookTopics(files) {
  return [...new Set(files.map((f) => SOURCES.exec(f)?.[1]).filter((t) => t && t !== 'README'))];
}

/** Открытые PR старше `self` с общей книгой: [{ number, topics }]. */
export function topicClashes(self, others) {
  const mine = new Set(bookTopics(self.files));
  return others
    .filter((o) => o.number < self.number)
    .map((o) => ({ number: o.number, topics: bookTopics(o.files).filter((t) => mine.has(t)) }))
    .filter((o) => o.topics.length);
}

const isTrain = (pr) => String(pr?.head?.ref).startsWith('merge-train/');

async function main() {
  let pr;
  try {
    pr = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? '', 'utf8'))?.pull_request;
  } catch {
    pr = null;
  }
  if (!pr) return console.log('✓ книга — один PR: нет события PR, проверять нечего.');
  if (isTrain(pr)) return console.log('✓ книга — один PR: поезд очереди мержа не проверяется.');
  const api = process.env.GITHUB_API_URL ?? 'https://api.github.com';
  const R = `${api}/repos/${process.env.GITHUB_REPOSITORY}`;
  const headers = { accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const get = async (path) => {
    const r = await fetch(`${R}${path}`, { headers });
    if (!r.ok) throw new Error(`GET ${path}: HTTP ${r.status}`);
    return r.json();
  };
  const files = async (n) => (await get(`/pulls/${n}/files?per_page=100`)).map((f) => f.filename);
  try {
    const self = { number: pr.number, files: await files(pr.number) };
    if (!bookTopics(self.files).length) return console.log('✓ книга — один PR: PR не правит карты книг.');
    const open = (await get('/pulls?state=open&base=main&per_page=100')).filter(
      (o) => o.number < pr.number && !isTrain(o),
    );
    const others = [];
    for (const o of open) others.push({ number: o.number, files: await files(o.number) });
    const clashes = topicClashes(self, others);
    if (!clashes.length) return console.log(`✓ книга — один PR: ${bookTopics(self.files).join(', ')} — других открытых PR нет.`);
    for (const c of clashes) console.error(`✗ книга ${c.topics.join(', ')} уже в открытом PR #${c.number}: одна книга — один открытый PR.`);
    console.error('Что делать: доведи старший PR до мержа и перенеси работу туда или жди его мержа, затем перезапусти джобу.');
    process.exitCode = 1;
  } catch (err) {
    console.log(`::warning::книга — один PR: GitHub API недоступен (${err.message}), проверка пропущена.`);
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) main();
