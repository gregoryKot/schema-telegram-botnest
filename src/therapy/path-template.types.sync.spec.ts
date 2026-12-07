// Сверка (правило №4): потолки шаблонов пути на бэкенде и в shared читаются текстом.
import { readFileSync } from 'fs';
import { join } from 'path';
import * as limits from './path-template.types';

const site = readFileSync(
  join(__dirname, '..', '..', 'shared/src/therapy/path/ownTemplate.ts'),
  'utf8',
);

describe('шаблоны пути — бэкенд и shared знают одни потолки', () => {
  it.each([
    'OWN_TEMPLATES_MAX',
    'OWN_TEMPLATE_NAME_MAX',
    'OWN_TEMPLATE_ITEMS_MAX',
  ] as const)('%s — то же число', (name) => {
    const onSite = new RegExp(`export const ${name} = (\\d+);`).exec(site)?.[1];
    expect(Number(onSite)).toBe(limits[name]);
  });
});
