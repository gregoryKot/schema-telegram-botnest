// «Обзор» за минуту до встречи: запрос и заметка одной фразой, режимы, что изменилось с прошлой сессии. Чистые функции.
import { buildConceptGraph } from '../../../../shared/src/therapy/conceptGraph/conceptGraphModel';
import { conceptGraphSource } from '../../../../shared/src/therapy/conceptGraph/conceptGraphSource';
import type { BriefConcept } from '../../../../shared/src/therapy/conceptBrief/conceptBrief';
import { getModeById } from '../../../../shared/src/schemaTherapy/schemaTherapyData';
import { modeLook, type ModeLook } from '../../../../shared/src/theme/entityLook';
import { isSessionToday, upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { buildNoteItems, type DiaryEntry } from './notesModel';

// Граница предложения: знак конца, пробел и дальше заглавная, цифра или кавычка («т. е.» и «1. » не режутся).
// Без lookbehind: старые веб-вью на нём не разбирают весь чанк.
const BOUNDARY = /(\D[.!?…])\s+(?=[«"(\dA-ZА-ЯЁ])/g;

const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);
const sentences = (line: string) => line.replace(BOUNDARY, '$1\n').split('\n');
/** Одиночная точка в конце крупной фразы — лишняя; «…», «?» и «!» остаются. */
const bare = (s: string) => (s.endsWith('.') && !s.endsWith('..') ? s.slice(0, -1) : s);

export const firstPhrase = (text: string) => bare(sentences(lines(text)[0] ?? '')[0] ?? '');
export const lastPhrase = (text: string) => bare(sentences(lines(text).at(-1) ?? '').at(-1) ?? '');

export const RECALL_MODES = 3;
export interface RecallMode extends ModeLook { id: string; name: string }

/** Режимы концептуализации: здоровые не входят, описанные словами — первыми; имя — своё, если терапевт его дал. */
export function recallModes(concept: BriefConcept | null | undefined, local: BriefConcept): RecallMode[] {
  const { lanes } = buildConceptGraph(conceptGraphSource({ ...concept, ...local }), (ty) => ty);
  const all = [...lanes.child, ...lanes.critic, ...lanes.coping];
  return [...all.filter((m) => m.manifest), ...all.filter((m) => !m.manifest)].slice(0, RECALL_MODES)
    .map((m) => ({ id: m.modeId, name: m.alias || m.name, ...modeLook(m.modeId, getModeById(m.modeId)?.groupId) }));
}

/** Подпись узла плана: встреча сегодня — «Сегодня», иначе — «Дальше». */
export function sessionPlanTitle(client: { nextSession: string | null; meetingDays?: readonly number[] | null }, today: string): string {
  return isSessionToday(upcomingSession(client.nextSession, client.meetingDays, today), today) ? 'Сегодня' : 'Дальше';
}

const SAME_INDEX = 0.5;
export const SPARK = { width: 120, height: 34, pad: 4 };
const MIN_SPAN = 3; // из 10: иначе ровная неделя рисовалась бы горами

export interface Since {
  /** Слово про индекс; оценённых дней меньше двух — null. */
  word: string | null;
  /** Точки линии в холсте SPARK; пусто вместе со словом. */
  points: [number, number][];
  /** Последняя запись клиента с того дня; нет — ''. */
  entry: string;
}

function indexLine(history: readonly { date: string; index: number | null }[], sinceDay: string): Pick<Since, 'word' | 'points'> {
  const rated = history.filter((h): h is { date: string; index: number } => h.index != null && h.date >= sinceDay)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (rated.length < 2 || rated[0].date === rated[rated.length - 1].date) return { word: null, points: [] };
  const diff = rated[rated.length - 1].index - rated[0].index;
  const word = Math.abs(diff) < SAME_INDEX ? 'Держится ровно' : diff > 0 ? 'Стало лучше' : 'Стало хуже';
  const values = rated.map((r) => r.index);
  const span = Math.max(MIN_SPAN, Math.max(...values) - Math.min(...values));
  const low = (Math.max(...values) + Math.min(...values) - span) / 2;
  const day = (date: string) => Date.parse(date) / 86_400_000;
  const days = day(rated[rated.length - 1].date) - day(rated[0].date);
  const { width, height, pad } = SPARK;
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    word,
    points: rated.map((r) => [
      round(pad + ((day(r.date) - day(rated[0].date)) / days) * (width - 2 * pad)),
      round(height - pad - ((r.index - low) / span) * (height - 2 * pad)),
    ]),
  };
}

/** «С тех пор» — с дня прошлой сессии: линия индекса и последняя запись. Показать нечего — null. */
export function sinceLast(history: readonly { date: string; index: number | null }[], diary: DiaryEntry[], sinceDay: string): Since | null {
  const last = buildNoteItems(diary, [], []).reduce<{ date: string; text: string } | null>((found, i) => {
    const text = i.excerpt.trim();
    return text && i.date && i.date >= sinceDay && (!found || i.date > found.date) ? { date: i.date, text } : found;
  }, null);
  const line = indexLine(history, sinceDay);
  return line.word || last ? { ...line, entry: last?.text ?? '' } : null;
}
