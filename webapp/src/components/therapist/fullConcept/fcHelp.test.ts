import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { makeClientDetail } from '../clientDetail.test-helpers';
import { buildQuestions, FC_SCREEN_CHAPTERS } from './fcChapters';
import { fcSources } from './fcSources';
import { FC_EXAMPLE } from './help/fcExample';
import { FC_HELP } from './help/fcHelp';
import { ALLIANCE_MARKS, BOND_MARKS, NEED_MARKS, SPHERE_MARKS } from './help/fcMarks';
import type { Doc } from './fcTypes';
import { FC_HELP_WIDE } from './useFcHelp';

// Документ, при котором есть все виды вопросов: выбранные схемы, режимы, случай и цель.
const FULL: Doc = {
  schemas: { main: [{ schemaId: 'mistrust' }] },
  modes: {
    child: [{ id: 'e1', modeId: 'vulnerable_child' }],
    critics: [{ modeId: 'punitive_critic' }],
    copings: [{ modeId: 'detached_protector' }],
  },
  cycles: { items: [{ id: 'c1' }] },
  goals: { items: [{ id: 'g1' }] },
};
const questions = buildQuestions(fcSources(makeClientDetail()), FULL, {
  concerns: '', extra: { plan: [], work: [] }, draft: { cycle: 'c0', goal: 'g0' },
});
const file = (path: string) => readFileSync(join(__dirname, path), 'utf8');

describe('FullConcept: объяснения и пример', () => {
  it('у каждого вопроса есть подсказка, «зачем», «как отвечать» и пример своей главы', () => {
    for (const q of questions) {
      const help = FC_HELP[q.help];
      expect(help?.hint.trim(), q.id).toBeTruthy();
      expect(help.why.trim(), q.id).toBeTruthy();
      expect(help.how.length, q.id).toBeGreaterThan(0);
      expect(FC_EXAMPLE[q.help].chapter, q.id).toBe(q.chapter);
      expect(FC_EXAMPLE[q.help].lines.every(([label, text]) => label && text), q.id).toBe(true);
    }
  });

  it('лишних объяснений нет: каждое принадлежит какому-то вопросу', () => {
    const used = new Set<string>(questions.map((q) => q.help));
    expect(Object.keys(FC_HELP).filter((key) => !used.has(key))).toEqual([]);
    expect(Object.keys(FC_EXAMPLE).sort()).toEqual(Object.keys(FC_HELP).sort());
  });

  it('у каждой главы сказано, зачем она', () => {
    for (const c of FC_SCREEN_CHAPTERS) expect(c.about.trim(), c.id).toBeTruthy();
  });

  it('абзацы короткие: не длиннее 300 знаков', () => {
    const texts = [
      ...FC_SCREEN_CHAPTERS.map((c) => c.about),
      ...Object.values(FC_HELP).flatMap((h) => [h.hint, h.why, ...h.how]),
      ...Object.values(FC_EXAMPLE).flatMap((e) => [e.link ?? '', ...e.lines.map(([, text]) => text)]),
    ];
    expect(texts.filter((t) => t.length > 300)).toEqual([]);
  });

  it('пример берут только показ и тесты: сохранение, «Весь случай» и текст его не импортируют', () => {
    for (const path of ['fcSave.ts', 'useFullConcept.ts', 'fcCase.ts', 'fcCaseRest.ts', 'fcCaseText.ts', 'fcDoc.ts', 'FcCaseView.tsx', 'FcCaseParts.tsx']) {
      expect(file(path), path).not.toMatch(/fcExample|FcExample|\/example/);
    }
  });

  it('у каждой отметки каждой шкалы есть расшифровка', () => {
    const marks = { 'sphere-work': SPHERE_MARKS, 'need-attachment': NEED_MARKS, 'relation-alliance': ALLIANCE_MARKS, 'relation-bond': BOND_MARKS };
    for (const [id, expected] of Object.entries(marks)) {
      const scale = questions.find((q) => q.id === id)?.blocks.find((b) => b.kind === 'scale');
      if (scale?.kind !== 'scale') throw new Error(`нет шкалы у ${id}`);
      expect(scale.marks).toBe(expected);
      expect(scale.options.filter((o) => !scale.marks.by[o.id]).map((o) => o.id), id).toEqual([]);
    }
  });

  it('ширина, с которой объяснение встаёт колонкой, одна в коде и в стилях', () => {
    expect(file('../../../styles/full-concept-help.css')).toContain(`@media ${FC_HELP_WIDE} {`);
  });

  it('при печати объяснения и пример спрятаны', () => {
    const css = file('../../../styles/full-concept-help.css');
    expect(css).toMatch(/@media print\s*\{\s*\.fc-help,\s*\.fc-help-toggle,\s*\.fc-ex\s*\{\s*display:\s*none !important/);
  });
});
