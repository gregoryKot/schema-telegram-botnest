// Четыре клиента для сверки силуэта «Обзора»: ответы поверх CABINET_FIXTURES, форма — типами сайта.
import type { UserTask } from '../../shared/src/apiTypes';
import type { PlanItem } from '../../shared/src/therapy/plan/planItem';
import { CABINET_DATA_FIXTURES } from './cabinetData';
import { OFFLINE_CLIENT } from './therapistCabinet';

export type OverviewKind = 'empty' | 'plan' | 'usual' | 'full';

const ref = OFFLINE_CLIENT.urlCode;
const LONG =
  'На прошлой неделе мать позвонила трижды за вечер и попросила приехать немедленно, хотя договорённость была другой, и два дня держались вина и напряжение в плечах';
/** «Сейчас» спека — 2026-12-28; даты записей — вокруг прошлой встречи. */
const NOTE_DAY = '2026-12-21';

const from = <T>(key: string) => CABINET_DATA_FIXTURES[key] as T;

/** Ответы карточки клиента с приложением; у нового клиента — только сам клиент. */
export function overviewData(kind: OverviewKind): Record<string, unknown> {
  const text = (usual: string) => (kind === 'full' ? LONG : usual);
  const filled = kind === 'usual' || kind === 'full';
  const client = {
    ...OFFLINE_CLIENT,
    offline: false,
    nextSession: '2026-12-28T18:00',
    memo: filled ? text('Просит начинать с пары минут тишины') : null,
  };
  const out: Record<string, unknown> = {
    'GET /api/therapy/clients': [client],
  };
  if (kind === 'empty') return out;
  const plan = `GET /api/therapy/plan/${ref}`;
  out[plan] = from<PlanItem[]>(plan).map((i) => ({
    ...i,
    status: 'active',
    text: text(
      filled ? 'Рескриптинг: вечер, когда ушёл отец' : 'История жизни и запрос',
    ),
  }));
  if (!filled) return out;
  const tasks = `GET /api/therapy/tasks/client/${ref}`;
  const notes = `GET /api/therapy/notes/${ref}`;
  const concept = `GET /api/therapy/conceptualization/${ref}`;
  const [task] = from<UserTask[]>(tasks);
  out[tasks] = Array.from({ length: kind === 'full' ? 70 : 6 }, (_, i) => ({
    ...task,
    id: i + 1,
    text: text('Отмечать потребности каждый вечер'),
  }));
  const page = from<{ notes: object[]; total: number }>(notes);
  out[notes] = {
    ...page,
    notes: page.notes.map((n) => ({
      ...n,
      date: NOTE_DAY,
      text: text('Партнёр заметил, что сообщений стало меньше'),
      createdAt: `${NOTE_DAY}T10:00:00.000Z`,
    })),
  };
  out[concept] = {
    ...from<object>(concept),
    currentProblems: text('Тревога, когда партнёр не отвечает'),
    modeIds: ['vulnerable_child', 'punitive_critic', 'compliant_surrenderer'],
  };
  out[`GET /api/therapy/client-history/${ref}`] = [
    { date: '2026-12-22', index: 5, ratings: {} },
    { date: '2026-12-24', index: 6, ratings: {} },
    { date: '2026-12-27', index: 5, ratings: {} },
  ];
  out[`GET /api/therapy/client/${ref}/diary`] = [
    { type: 'gratitude', date: '2026-12-26', excerpt: text('Удалось уснуть') },
  ];
  return out;
}
