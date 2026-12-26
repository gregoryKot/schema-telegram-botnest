import { readFileSync } from 'fs';
import { join } from 'path';
import { SHEET_IDS, SHEET_PLACES } from './sheet-events.constants';

// №4: id листов и места живут на фронте, белый список события — здесь.
const read = (p: string) => readFileSync(join(__dirname, '../..', p), 'utf8');

describe('sheet_download: списки совпадают с фронтом', () => {
  it('id листов', () => {
    const src = read('webapp/src/worksheets/sheets/request.ts');
    const ids = [...src.matchAll(/\{ id: '([a-z_]+)'/g)].map((m) => m[1]);
    expect([...ids].sort()).toEqual([...SHEET_IDS].sort());
  });

  it('места', () => {
    const src = read('shared/src/share/sheetAnalytics.ts');
    const line = /export type SheetPlace = (.*);/.exec(src)?.[1] ?? '';
    const places = [...line.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
    expect(places).toEqual([...SHEET_PLACES]);
  });
});
