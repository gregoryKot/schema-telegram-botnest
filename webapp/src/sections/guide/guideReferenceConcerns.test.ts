// Каждая статья вкладки «Диагнозы и темы» приходит со своим знаком из GUIDE_SIGNS и лежит в своей группе из CONCERN_GROUPS.
import { describe, expect, it } from 'vitest';
import { buildConcernGuides } from '../../../../shared/src/schemaTherapy/guide';
import { GUIDE_SIGNS } from '../../components/art/guideSignsModel';
import { CONCERN_GROUPS, CONCERN_SIGN, concernGroups, concernGuideLook } from './guideReferenceConcerns';

describe('знаки статей «Запросов»', () => {
  const ids = buildConcernGuides((t) => t).map((c) => c.id);

  it('у каждой статьи есть знак из реестра', () => {
    for (const id of ids) expect(GUIDE_SIGNS, id).toContain(concernGuideLook(id).sign);
  });

  it('в таблице знаков нет ключей без статьи', () => {
    expect(Object.keys(CONCERN_SIGN).filter((id) => !ids.includes(id))).toEqual([]);
  });
});

describe('группы «Запросов»', () => {
  const guides = buildConcernGuides((t) => t);

  it('каждая статья в группе из CONCERN_GROUPS, «Другие запросы» пусты, порядок групп — как в реестре', () => {
    const groups = concernGroups(guides);
    expect(groups.map((g) => g.key)).toEqual(CONCERN_GROUPS.map((g) => g.id));
    expect(groups.flatMap((g) => g.items.map((i) => i.id)).sort()).toEqual(guides.map((c) => c.id).sort());
    expect(groups.find((g) => g.key === 'other')?.items).toEqual([]);
  });

  it('каждый id из ids — существующая статья, и ни одна не записана в две группы', () => {
    const ids = CONCERN_GROUPS.flatMap((g) => g.ids);
    expect(ids.filter((id) => !guides.some((c) => c.id === id))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
