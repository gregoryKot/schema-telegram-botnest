import { describe, expect, it } from 'vitest';
import { ALL_MODES } from '../schemaTherapyData';
import {
  buildProposedModeGuides,
  buildSchemaGuides,
  modeGuide,
} from '../guide';
import { GUIDE_SOURCES } from '../guide/sources';
import { getProposedModeById, PROPOSED_MODES } from './modeProposed';

const tr = (ty: string) => ty;
const guides = buildProposedModeGuides(tr);
// Режим SMI-3 без базового режима: работа — в разделе схемы, сам раздел короткий.
const isBare = (g: { sources: string; techniques: unknown[] }) =>
  g.sources.startsWith('[Мамали, 2026]') && g.techniques.length === 0;

describe('неофициальные режимы справочника (#2079)', () => {
  it('id уникальны и не пересекаются с базовыми режимами', () => {
    const ids = PROPOSED_MODES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    const base = new Set(ALL_MODES.map((m) => m.id));
    expect(ids.filter((id) => base.has(id))).toEqual([]);
  });

  it('у каждого режима ровно один раздел, в порядке реестра', () => {
    expect(guides.map((g) => g.modeId)).toEqual(
      PROPOSED_MODES.map((m) => m.id),
    );
  });

  it('раздел по форме: техник 2–5, заданий 1–4, источник на полке', () => {
    const shelf = new Set(GUIDE_SOURCES.map((s) => s.key));
    for (const g of guides) {
      if (isBare(g)) {
        expect(g.techniques, g.modeId).toEqual([]);
        expect(g.sources, g.modeId).toMatch(
          /^\[Мамали, 2026\](, \[Арнтц, 2021\])?$/,
        );
        continue;
      }
      expect(g.techniques.length, g.modeId).toBeGreaterThanOrEqual(2);
      expect(g.techniques.length, g.modeId).toBeLessThanOrEqual(5);
      expect(g.betweenSessions.length, g.modeId).toBeGreaterThanOrEqual(1);
      expect(g.betweenSessions.length, g.modeId).toBeLessThanOrEqual(4);
      expect(
        g.betweenSessions.some(
          (b) => b.kind === 'task' && b.type === 'mode_intro',
        ),
        g.modeId,
      ).toBe(false);
      const keys = ['Эдвардс, 2022', 'Мамали, 2026', 'Лэйси, 2024'];
      expect(keys.every((k) => shelf.has(k))).toBe(true);
      expect(
        keys.some((k) => g.sources.includes(`[${k}]`)),
        g.modeId,
      ).toBe(true);
    }
  });

  it('лист режима находит и неофициальный раздел, группа — копинг или общий вид', () => {
    expect(modeGuide(tr, 'over_analyzer')?.modeId).toBe('over_analyzer');
    expect(getProposedModeById('rebel')?.groupId).toBe(
      'coping_overcompensation',
    );
    expect(getProposedModeById('catastrophiser')?.groupId).toBeUndefined();
    expect(getProposedModeById('vulnerable_child')).toBeUndefined();
    expect(getProposedModeById('rejected_child')?.groupId).toBe('child');
    expect(getProposedModeById('authentic_child')?.groupId).toBe('healthy');
    expect(getProposedModeById('shaming_critic')?.groupId).toBe('critic');
  });

  it('режим SMI-3 без базового режима не копирует раздел схемы, а ведёт к нему связью', () => {
    const schema = buildSchemaGuides(tr).find(
      (s) => s.schemaId === 'social_isolation',
    )!;
    const mode = modeGuide(tr, 'alienated_child')!;
    expect(schema.modeIds).toContain('alienated_child');
    expect(mode.techniques).toEqual([]);
    expect(mode.betweenSessions).toEqual([]);
    expect(mode.voice).toBeUndefined();
    expect(mode.relationship).toBeUndefined();
    expect(mode.what).toContain('«Социальная отчуждённость»');
    expect(mode.what).toContain('«Связано»');
    expect(mode.sources).toBe('[Мамали, 2026]');
  });

  it('ни один неофициальный режим не несёт текст раздела схемы', () => {
    const schemaTexts = new Set(
      buildSchemaGuides(tr)
        .flatMap((s) => [
          s.inSession,
          s.reparenting,
          s.stuck ?? '',
          ...s.interventions,
        ])
        .filter((t) => t.length > 0),
    );
    for (const g of guides) {
      const texts = [
        g.relationship,
        g.experiential,
        g.stuck,
        ...(g.voice ?? []),
        ...(g.more ?? []),
      ];
      const copied = texts.filter(
        (t) => t && [...schemaTexts].some((x) => t.includes(x)),
      );
      expect(copied, g.modeId).toEqual([]);
      expect(g.relationship ?? '', g.modeId).not.toMatch(/^По разделу схемы/);
    }
  });

  it('сердитый режим SMI-3 берёт работу из раздела Сердитого Ребёнка, без его карточки', () => {
    const angry = modeGuide(tr, 'angry_child')!;
    const mode = modeGuide(tr, 'sulking_child')!;
    expect(mode.techniques).toEqual(angry.techniques);
    expect(mode.what).toContain('связанные схемы');
    expect(mode.what).toContain('Сердитый Ребёнок');
    expect(
      mode.betweenSessions.some(
        (b) => b.kind === 'task' && b.type === 'mode_intro',
      ),
    ).toBe(false);
  });

  it('имя режима в SMI-3 — пунктом «Подробнее» и у базового, и у неофициального', () => {
    expect(modeGuide(tr, 'humiliated_child')?.more?.at(-1)).toContain(
      'Inferior/Ashamed Child',
    );
    expect(modeGuide(tr, 'comic_protector')?.sources).toContain(
      '[Мамали, 2026]',
    );
  });

  it('функции здоровых режимов из статей — пунктами и метками без повторов', () => {
    const ha = modeGuide(tr, 'healthy_adult')!;
    expect(ha.more?.some((l) => l.includes('Bond'))).toBe(true);
    expect(ha.sources.match(/\[Якын, 2023\]/g)).toHaveLength(1);
    expect(modeGuide(tr, 'good_parent')?.sources).toContain(
      '[Фассбиндер, 2016]',
    );
  });
});
