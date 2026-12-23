// Правило №4: зеркало детекции в бэкенде обязано совпадать с shared/.
import { readFileSync } from 'fs';
import { join } from 'path';

const ROOT = join(__dirname, '..', '..', '..');

describe.each([
  'crisisMarkers.ts',
  'crisisPatternBuilder.ts',
  'crisisPatterns.ts',
  'searchNormalize.ts',
])('зеркало %s', (name) => {
  it('содержит shared-файл целиком (иначе: node scripts/sync-crisis-markers.mjs)', () => {
    const shared = readFileSync(join(ROOT, 'shared/src/utils', name), 'utf8');
    const mirror = readFileSync(join(__dirname, name), 'utf8');
    expect(mirror.includes(shared)).toBe(true);
  });
});
