// Клиент с шагом плана (plans.controller.ts): окно «как прошёл шаг» и «Убрать план».
// Сервер ставит день на завтра, у стаба — вчера: просроченный план иначе не получить.
import type { StubApiHandle } from './stubApi';
import { useKeys, type DataPart } from './clientDataPart';
import { dayBack } from './stubRating';

// PracticePlan (prisma) как отдаёт readPlan: userId — числом. Дата — от «сейчас» стаба в момент
// заведения данных, не импорта модуля (stubClock.ts).
const NEED_ID = 'attachment';
const TEXT = 'Написать подруге';
const plan = () => ({
  id: 1,
  userId: 1,
  needId: NEED_ID,
  practiceText: TEXT,
  scheduledDate: dayBack(1),
  reminderUtcHour: null,
  done: null,
  checkedAt: null,
  createdAt: `${dayBack(1)}T09:00:00.000Z`,
});
const KEYS = ['GET /api/plan/pending', 'GET /api/plans/history'];
const made = [
  {
    path: '/api/plan',
    body: { needId: NEED_ID, practiceText: TEXT },
  },
];
const planVolatile = {
  '*.id': 'id строки: его выдаёт база',
  '*.userId': 'id пользователя кейса: у каждой ручки свой',
  '*.scheduledDate': 'сервер ставит завтра, стаб — вчера (просрочен)',
  '*.createdAt': 'время записи',
};

export const PLANS: DataPart = {
  get fixtures() {
    return Object.fromEntries(KEYS.map((k) => [k, [plan()]]));
  },
  seed: { 'GET /api/plan/pending': made, 'GET /api/plans/history': made },
  volatile: {
    'GET /api/plan/pending': planVolatile,
    'GET /api/plans/history': planVolatile,
  },
};
export const withPlans = (api: StubApiHandle) => useKeys(api, PLANS, KEYS);
