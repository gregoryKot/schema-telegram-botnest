import type { PracticeNote, PracticeNotesBuilder } from './types';
import { luzMark } from './luzMerge';
import { buildPracticeGroup } from './practiceGroup';

const sizeLuz = [
  'Детская группа [Луз, гл. 18]. Для детей и подростков размер другой: 8–10 участников, в большей замкнутых и неловких детей не замечают. Во взрослой группе — восемь на двух ведущих, у опытных 10–12. Подробности — в разделе «Группа для детей и подростков».',
];

const roleplayLuz = [
  'С детьми и подростками [Луз, гл. 18]. Ролевая игра с Карающим Критиком — с девяти лет. Критиков играют в масках, чтобы не слиться с ролью; игроки здоровой стороны (их вдвое больше) сначала утешают Уязвимых, затем отвечают Критику уверенно или смешно. Роль снимают словами «я не Критик, я — имя».',
  'Продолжение [Луз, гл. 18]. Роли меняются; после игры спрашивают чувства Критиков, Уязвимых и здоровой стороны, затем каждый говорит, какие слова хотел бы слышать вместо критических, и группа передаёт их хором или шёпотом на ухо.',
];

const add = (
  notes: PracticeNote[],
  id: string,
  extra: string[],
): PracticeNote[] =>
  notes.map((n) =>
    n.id === id
      ? {
          ...n,
          more: [...(n.more ?? []), ...extra],
          sources: luzMark(n.sources, extra),
        }
      : n,
  );

/** Групповые заметки с дополнениями Луз (гл. 18): practiceGroup.ts и practiceGroupPlay.ts в бейслайне размера. */
export const buildGroupLuz: PracticeNotesBuilder = (tr) =>
  add(
    add(buildPracticeGroup(tr), 'group_therapy', sizeLuz),
    'group_mode_roleplay',
    roleplayLuz,
  );
