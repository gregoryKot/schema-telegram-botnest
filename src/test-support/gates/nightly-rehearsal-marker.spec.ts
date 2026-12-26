// nightly.yml, джоба backup-restore сеет строку сырым SQL мимо типов: значение
// source обязано входить в набор, который пропускает CHECK в БД.
import { readFileSync } from 'fs';
import { join } from 'path';
import { POST_SOURCES } from '../../bot/healthy-adult.pool-rate';

const NIGHTLY = readFileSync(
  join(process.cwd(), '.github', 'workflows', 'nightly.yml'),
  'utf8',
);

/** source каждой вставки в HealthyAdultPost; форма вставки другая — пусто. */
const seededSources = (yml: string): string[] =>
  [
    ...yml.matchAll(
      /INSERT INTO \\"HealthyAdultPost\\" \(text, source\) VALUES \('[^']*', '([^']*)'\)/g,
    ),
  ].map((m) => m[1]);

const rejected = (yml: string): string[] =>
  seededSources(yml).filter(
    (s) => !(POST_SOURCES as readonly string[]).includes(s),
  );

describe('nightly.yml, backup-restore: контрольная строка проходит CHECK', () => {
  it('вставка найдена, и её source разрешён базой', () => {
    expect(seededSources(NIGHTLY)).toHaveLength(1);
    expect(rejected(NIGHTLY)).toEqual([]);
  });

  it('контрольный образец: чужой source пойман', () => {
    const bad = `psql -c "INSERT INTO \\"HealthyAdultPost\\" (text, source) VALUES ('$MARKER', 'nightly-rehearsal');"`;
    expect(rejected(bad)).toEqual(['nightly-rehearsal']);
  });
});
