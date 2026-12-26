import { exerciseCard } from '../../../../shared/src/exercises/exerciseCatalog';
import { buildModeIntroQuestions } from '../../../../shared/src/mode/modeIntroQuestions';
import { buildModes } from '../../../../shared/src/flashcard/modes';
import { SCHEMA_QUESTIONS } from '../../components/exercises/flashcardQuestions';
import { findMode, findSchema } from '../../components/exercises/cardFlow/cardEntities';
import type { Sheet, SheetRow } from '../types';
import type { SheetRequest } from './request';
import type { SheetTr } from './day';
import { day } from './day';

type Of<K extends SheetRequest['id']> = Extract<SheetRequest, { id: K }>;

const rowsOf = (qs: { key: string; label: string; hint: string }[], a?: Record<string, string>): SheetRow[] =>
  qs.map((q) => ({ title: q.label, hint: q.hint, answer: a && (a[q.key] ?? '') }));

export function schemaSheet({ schemaId, answers }: Of<'schema'>, tr: SheetTr): Sheet {
  const s = findSchema(schemaId);
  return {
    file: 'kartochka-shemy', eyebrow: s ? 'Карточка схемы' : exerciseCard('schema').eyebrow, title: s?.name ?? 'Карточка схемы', date: day(answers),
    lede: s?.desc ?? tr('Впиши название схемы и ответь на вопросы. Коротко, своими словами.', 'Впишите название схемы и ответьте на вопросы. Коротко, своими словами.'),
    blocks: [{ kind: 'rows', rows: [...(s ? [] : [{ title: 'Какая это схема?' }]), ...rowsOf(SCHEMA_QUESTIONS, answers)] }],
  };
}

export function modeSheet({ modeId, answers }: Of<'mode'>, tr: SheetTr): Sheet {
  const m = findMode(modeId);
  return {
    file: 'kartochka-rezhima', eyebrow: m ? 'Карточка режима' : exerciseCard('mode').eyebrow, title: m?.name ?? 'Карточка режима', date: day(answers),
    lede: m?.desc ?? tr('Впиши название режима и ответь на вопросы. Коротко, своими словами.', 'Впишите название режима и ответьте на вопросы. Коротко, своими словами.'),
    blocks: [{ kind: 'rows', rows: [...(m ? [] : [{ title: 'Какой это режим?' }]), ...rowsOf(buildModeIntroQuestions(), answers)] }],
  };
}

/** «Мне плохо» — четыре шага на бумаге: лист держат под рукой и заполняют в трудный момент. */
export function flashcardSheet(tr: SheetTr): Sheet {
  return {
    file: 'kartochka-na-trudnyj-moment', eyebrow: 'Когда трудно', title: 'Карточка на трудный момент', date: { kind: 'day' },
    lede: tr('Четыре коротких шага. Держи лист под рукой и заполни, когда накрывает.', 'Четыре коротких шага. Держите лист под рукой и заполните, когда накрывает.'),
    blocks: [{ kind: 'rows', rows: [
      { title: 'Какой режим сейчас включился?', hint: buildModes(tr).map((m) => m.label).join(', ') },
      { title: 'Что скажет Здоровый Взрослый?', hint: tr('Слова, которые помогают именно тебе', 'Слова, которые помогают именно вам') },
      { title: 'Какая потребность сейчас не удовлетворена?' },
      { title: tr('Что одно маленькое действие ты можешь сделать прямо сейчас?', 'Что одно маленькое действие вы можете сделать прямо сейчас?') },
    ] }],
  };
}
