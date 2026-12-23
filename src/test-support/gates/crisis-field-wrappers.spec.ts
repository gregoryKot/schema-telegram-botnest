import { uncoveredWrapperConsumers } from '../field-wrappers';

const detects = (src: string) => src.includes('detectCrisis');
const WRAPPER = `export function NoteBox(p: { onText: (v: string) => void }) {
  return <textarea onChange={(e) => p.onText(e.target.value)} />;
}`;
const run = (consumer: string, excused: string[] = []) =>
  uncoveredWrapperConsumers(
    { 'NoteBox.tsx': WRAPPER, 'Screen.tsx': consumer },
    ['NoteBox.tsx'],
    (p) => excused.includes(p) || p === 'NoteBox.tsx',
    detects,
  );

describe('поле под своим именем тега не выпадает из кризисного скана', () => {
  const PLAIN = `import { NoteBox } from './NoteBox';\n<NoteBox />`;

  it('красный: потребитель без детекции и без причины', () => {
    expect(run(PLAIN)).toEqual(['Screen.tsx → NoteBox']);
  });

  it('красный: импорт под псевдонимом и по умолчанию', () => {
    expect(run(`import { NoteBox as Box } from './NoteBox';`)).toHaveLength(1);
    expect(run(`import Other from './NoteBox';`)).toHaveLength(1);
  });

  it('красный: ленивый импорт', () => {
    expect(run(`const B = lazy(() => import('./NoteBox'));`)).toHaveLength(1);
  });

  it('зелёный: чужой файл с тем же именем', () => {
    expect(run(`import { NoteBox } from './other/NoteBox';`)).toEqual([]);
  });

  it('зелёный: потребитель освобождён поимённо', () => {
    expect(run(PLAIN, ['Screen.tsx'])).toEqual([]);
  });

  it('зелёный: импорт только типа', () => {
    expect(run(`import type { NoteBox } from './NoteBox';`)).toEqual([]);
  });
});
