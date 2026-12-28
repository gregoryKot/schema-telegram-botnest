import { exerciseCard } from '../../../../shared/src/exercises/exerciseCatalog';
import { PHRASE_CRITERIA } from '../../../../shared/src/phraseCheck/criteria';
import {
  LETTER_HELLO, PHRASE_QUESTION, PHRASE_REWRITE, SAFE_PLACE_QUESTION,
  buildBeliefTexts, buildLetterLede, buildPhraseLede, buildPhraseRewriteHint, buildSafePlaceLede,
} from '../../components/exercises/exerciseTexts';
import { NEEDS } from '../../components/exercises/childhoodWheel/needs';
import { SENSES } from '../../components/exercises/safePlaceText';
import { needDataInk } from '../../../../shared/src/share/kit/ink';
import { HINT_INK } from '../pdf/theme';
import type { Sheet, SheetCell, WheelSector } from '../types';
import type { SheetRequest } from './request';
import { day, type SheetTr } from './day';

type Of<K extends SheetRequest['id']> = Extract<SheetRequest, { id: K }>;

/** Доводы парами: каждый в своей строке таблицы, поэтому длинный список переходит на следующий лист. */
const pairs = (left: string[], right: string[]) =>
  Array.from({ length: Math.max(1, left.length, right.length) }, (_, i) => [{ text: left[i] ?? (i ? '' : '—') }, { text: right[i] ?? (i ? '' : '—') }]);

export function beliefSheet({ answers: a }: Of<'belief'>, tr: SheetTr): Sheet {
  const t = buildBeliefTexts(tr);
  const card = exerciseCard('belief');
  return {
    file: 'proverka-ubezhdeniya', eyebrow: card.eyebrow, title: card.title, lede: t.lede, date: day(a),
    blocks: [
      { kind: 'rows', plain: true, blankH: 30, rows: [{ ...t.belief, answer: a?.belief }] },
      { kind: 'grid', blankH: a ? 9 : 112, rows: 1, columns: [{ title: 'Что подтверждает', hint: t.forHint }, { title: 'Что опровергает', hint: t.againstHint }],
        cells: a && pairs(a.forList, a.againstList) },
      { kind: 'rows', plain: true, rows: [{ ...t.reframe, answer: a?.reframe }] },
    ],
  };
}

export function letterSheet({ answers: a }: Of<'letter'>, tr: SheetTr): Sheet {
  const card = exerciseCard('letter');
  return { file: 'pismo-sebe', eyebrow: card.eyebrow, title: card.title, lede: buildLetterLede(tr), date: day(a), blocks: [{ kind: 'lines', lead: LETTER_HELLO, text: a?.text }] };
}

export function safeSheet({ answers: a }: Of<'safe'>, tr: SheetTr): Sheet {
  const card = exerciseCard('safe');
  return {
    file: 'bezopasnoe-mesto', eyebrow: card.eyebrow, title: card.title, lede: buildSafePlaceLede(tr), date: day(a),
    blocks: [{ kind: 'rows', rows: [
      { title: SAFE_PLACE_QUESTION, answer: a?.overview },
      ...SENSES.map((s) => ({ title: s.label, hint: `Например: ${s.ph}`, answer: a && (a.senses[s.k] ?? '') })),
    ] }],
  };
}

/** Цвет потребности — тот же, что на экране; в PDF он идёт числами. */
function needRgb(id: string): WheelSector['color'] {
  const n = parseInt((needDataInk(id) ?? '').slice(1), 16);
  return Number.isNaN(n) ? HINT_INK : [n >> 16, (n >> 8) & 255, n & 255];
}

export function wheelSheet({ answers: a }: Of<'wheel'>, tr: SheetTr): Sheet {
  const card = exerciseCard('wheel');
  return {
    file: 'koleso-detstva', eyebrow: card.eyebrow, title: card.title, date: day(a),
    lede: 'Пять базовых эмоциональных потребностей: насколько каждая была закрыта в детстве, примерно до 12 лет.',
    blocks: [
      ...(a ? [] : [{ kind: 'note' as const, lead: 'Как заполнять', text: tr(
        'Оцени каждую потребность от 0 до 10. Ноль: совсем не закрыта, десять: закрыта полностью. Закрась сектор от центра до нужного кольца и впиши ту же цифру в таблицу. Правильных цифр нет, ставь по первому ощущению.',
        'Оцените каждую потребность от 0 до 10. Ноль: совсем не закрыта, десять: закрыта полностью. Закрасьте сектор от центра до нужного кольца и впишите ту же цифру в таблицу. Правильных цифр нет, ставьте по первому ощущению.',
      ) }]),
      { kind: 'wheel', sectors: NEEDS.map((n) => ({ title: n.label, hint: n.question, color: needRgb(n.id), value: a?.[n.id] })) },
    ],
  };
}

export function warmSheet({ answers: a }: Of<'warm'>, tr: SheetTr): Sheet {
  const card = exerciseCard('warm');
  return {
    file: 'tyoplye-slova', eyebrow: card.eyebrow, title: card.title, date: day(a),
    lede: tr('Слова, которые поддерживают. Собери их здесь и перечитывай, когда трудно.', 'Слова, которые поддерживают. Соберите их здесь и перечитывайте, когда трудно.'),
    blocks: [{
      kind: 'grid', rows: a?.length ? undefined : 8, cells: a?.length ? a.map((w) => [{ text: w.source }, { text: w.text }]) : undefined,
      columns: [{ title: 'Когда это нужно', hint: 'Ситуация или чувство', w: 0.36 }, { title: 'Что сказать себе', hint: 'Голосом Здорового Взрослого', w: 0.64 }],
    }],
  };
}

export function phraseSheet({ answers: a }: Of<'phrase'>, tr: SheetTr): Sheet {
  const card = exerciseCard('phrase');
  const cells = PHRASE_CRITERIA.map((c): SheetCell[] => [
    { text: c.question },
    { text: c.care, check: true, checked: a && !a.marks.includes(c.id) },
    { text: c.critic, check: true, checked: a?.marks.includes(c.id) },
  ]);
  return {
    file: 'kritik-ili-zabota', eyebrow: card.eyebrow, title: card.title, lede: buildPhraseLede(tr), date: day(a),
    blocks: [
      { kind: 'rows', plain: true, blankH: 20, rows: [{ title: PHRASE_QUESTION, answer: a?.phrase }] },
      { kind: 'grid', blankH: 13, cells, columns: [{ title: 'Примета', w: 0.9 }, { title: 'Так звучит забота' }, { title: 'Так звучит критик' }] },
      { kind: 'rows', plain: true, rows: [{ title: PHRASE_REWRITE, hint: buildPhraseRewriteHint(tr), answer: a?.rewrite }] },
    ],
  };
}
