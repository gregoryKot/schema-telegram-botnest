import { describe, expect, it } from 'vitest';
import { ALL_MODES } from '../schemaTherapyData';
import { buildModeGuides } from './index';
import { EXTENDED_MODE_IDS, extendedModeLabel } from './modeExtended';

const tr = (ty: string) => ty;
const guides = new Map(buildModeGuides(tr).map((g) => [g.modeId, g]));
const label = (id: string) =>
  extendedModeLabel(id, guides.get(id)?.sources ?? '');

describe('расширенный список режимов (#2079)', () => {
  it('18 режимов MODE_GROUPS, остальные 18 — базовый список', () => {
    const all = ALL_MODES.map((m) => m.id);
    expect(EXTENDED_MODE_IDS).toHaveLength(18);
    expect(EXTENDED_MODE_IDS.every((id) => all.includes(id))).toBe(true);
    expect(all.length - EXTENDED_MODE_IDS.length).toBe(18);
  });

  it('у режима из расширенного списка пометка с автором и годом, у базового — нет', () => {
    expect(label('pollyanna')).toMatch(
      /^Расширенный список · \S+.*, (19|20)\d{2}$/,
    );
    expect(label('vulnerable_child')).toBeUndefined();
    expect(label('healthy_adult')).toBeUndefined();
  });

  it('без книги с годом в sources — без пометки', () => {
    expect(extendedModeLabel('pollyanna', '')).toBeUndefined();
    expect(
      extendedModeLabel('pollyanna', '[Нет такой, гл. 1]'),
    ).toBeUndefined();
  });
});
