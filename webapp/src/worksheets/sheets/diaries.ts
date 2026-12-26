import { buildModeDiarySteps } from '../../../../shared/src/mode/modeDiarySteps';
import { modeClinicalName } from '../../../../shared/src/mode/modeDisplayName';
import { NEED_COLOR_ORDER } from '../../../../shared/src/needs/needColors';
import { NEED_NAMES } from '../../../../shared/src/needs/needNames';
import { SCHEMA_DIARY_STEP_ORDER, buildSchemaDiaryChipLabels, buildSchemaDiarySteps } from '../../../../shared/src/schema/schemaDiarySteps';
import { EMOTIONS, getSchemaById } from '../../schemaTherapyData';
import { GRATITUDE_LEDE } from '../../components/exercises/exerciseTexts';
import type { Sheet, SheetRow } from '../types';
import type { SheetRequest } from './request';
import { day, type SheetTr } from './day';

type Of<K extends SheetRequest['id']> = Extract<SheetRequest, { id: K }>;

const WEEK = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const ONE_MOMENT = (tr: SheetTr) => tr(
  'Один лист на одну ситуацию, которая зацепила. Отвечай своими словами, как получится.',
  'Один лист на одну ситуацию, которая зацепила. Отвечайте своими словами, как получится.',
);

export function schemaDiarySheet({ answers: a }: Of<'schema_diary'>, tr: SheetTr): Sheet {
  const steps = Object.fromEntries(buildSchemaDiarySteps(tr).map((s) => [s.key, s]));
  const chips = buildSchemaDiaryChipLabels(tr);
  const names = a?.schemaIds.map((id) => getSchemaById(id)?.name).filter(Boolean).join(', ');
  const rows = SCHEMA_DIARY_STEP_ORDER.map((key): SheetRow => {
    if (key === 'emotions') return {
      title: chips.emotions.title, hint: 'И насколько сильные, от 1 до 5',
      answer: a && a.emotions.map((e) => `${EMOTIONS.find((x) => x.id === e.id)?.label ?? e.id} (${e.intensity})`).join(', '),
    };
    if (key === 'schemas') return {
      title: 'Какая схема сработала', hint: steps.schemaOrigin.title,
      answer: a && [names, a.schemaOrigin].filter(Boolean).join('\n'),
    };
    return { title: steps[key].title, hint: steps[key].hint, answer: a && (a[key] ?? '') };
  });
  return { file: 'dnevnik-shem', eyebrow: 'Разбор одной ситуации', title: 'Дневник схем', lede: ONE_MOMENT(tr), date: day(a, a?.createdAt), blocks: [{ kind: 'rows', rows }] };
}

export function modeDiarySheet({ answers: a }: Of<'mode_diary'>, tr: SheetTr): Sheet {
  const rows: SheetRow[] = buildModeDiarySteps(tr).map((s) => ({ title: s.title, hint: s.hint, answer: a && (a[s.key as 'situation'] ?? '') }));
  rows.splice(1, 0, { title: 'Какой режим включился?', answer: a && modeClinicalName(a.modeId) });
  rows.push({ title: tr('Что бы сказал твой Здоровый Взрослый?', 'Что бы сказал ваш Здоровый Взрослый?'), answer: a && (a.healthyResponse ?? '') });
  return { file: 'dnevnik-rezhimov', eyebrow: 'Разбор одной ситуации', title: 'Дневник режимов', lede: ONE_MOMENT(tr), date: day(a, a?.createdAt), blocks: [{ kind: 'rows', rows }] };
}

export function modeWeekSheet(tr: SheetTr): Sheet {
  return {
    file: 'dnevnik-rezhima-na-nedelyu', eyebrow: 'Дневник на неделю', title: 'Дневник режима', date: { kind: 'week' }, landscape: true,
    lede: tr(
      'Отмечай, в каких ситуациях и как включались режимы. Хватит пары слов в клетке. Пустой день тоже нормально.',
      'Отмечайте, в каких ситуациях и как включались режимы. Хватит пары слов в клетке. Пустой день тоже нормально.',
    ),
    blocks: [{ kind: 'grid', labels: WEEK, columns: [
      { title: 'Режим', hint: 'Кто включился', w: 0.9 }, { title: 'Ситуация', hint: 'Что произошло' }, { title: 'Мысли' }, { title: 'Чувства' },
      { title: 'Тело', hint: 'Что ощущалось' }, { title: 'Действия', hint: 'Что именно' },
      { title: 'Потребность', hint: 'Что на самом деле было нужно', w: 1.12 }, { title: 'Детство', hint: 'Какое воспоминание всплыло' },
    ] }],
  };
}

export function gratitudeSheet({ answers: a }: Of<'gratitude'>): Sheet {
  const base = { file: 'dnevnik-blagodarnosti', title: 'Дневник благодарности', lede: GRATITUDE_LEDE };
  if (a) return { ...base, eyebrow: 'За что спасибо', date: day(a, a.date), blocks: [{ kind: 'grid', columns: [{ title: 'За что спасибо' }], cells: a.items.filter((i) => i.trim()).map((text) => [{ text }]) }] };
  return {
    ...base, eyebrow: 'Дневник на неделю', date: { kind: 'week' }, landscape: true,
    blocks: [{ kind: 'grid', labels: WEEK, columns: [
      { title: 'Хорошее', hint: 'Что произошло сегодня' }, { title: 'Люди', hint: 'Кто помог или поддержал' }, { title: 'Момент', hint: 'Который хочется запомнить' },
    ] }],
  };
}

export function trackerWeekSheet(tr: SheetTr): Sheet {
  return {
    file: 'treker-potrebnostej', eyebrow: 'Трекер на неделю', title: 'Потребности за неделю', date: { kind: 'week' }, landscape: true,
    lede: tr(
      'Вечером поставь каждой потребности оценку от 0 до 10: насколько она была закрыта сегодня. За 3–5 дней видно, чего не хватает и когда.',
      'Вечером поставьте каждой потребности оценку от 0 до 10: насколько она была закрыта сегодня. За 3–5 дней видно, чего не хватает и когда.',
    ),
    blocks: [{ kind: 'grid', labels: NEED_COLOR_ORDER.map((id) => NEED_NAMES[id]), columns: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((title) => ({ title })) }],
  };
}

/** «Своё задание» терапевта: формулировка и линейки под ответ. */
export function ownTaskSheet({ text }: Of<'own_task'>): Sheet {
  return { file: 'zadanie', eyebrow: 'Между встречами', title: 'Задание', lede: text, task: true, date: { kind: 'day' }, blocks: [{ kind: 'lines' }] };
}
