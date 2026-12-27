// @vitest-environment jsdom
// Правило печати прячет приложение только вместе с листом — без листа Ctrl+P не белый.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../styles/path-print.css'), 'utf8');
const selector = /([^\n{}]*:not\(\.prt-sheet\))\s*\{\s*display:\s*none/.exec(css)?.[1].trim() ?? '';
const hidden = () => [...document.querySelectorAll(selector)].map((el) => el.id);

afterEach(() => { document.body.innerHTML = ''; });

it('без листа ничего не прячется', () => {
  document.body.innerHTML = '<div id="root"></div><div id="portal"></div>';
  expect(hidden()).toEqual([]);
});

it('с листом прячется всё, кроме него', () => {
  document.body.innerHTML = '<div id="root"></div><article id="sheet" class="prt-sheet"></article>';
  expect(hidden()).toEqual(['root']);
});
