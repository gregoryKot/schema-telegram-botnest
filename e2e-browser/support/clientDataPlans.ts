// Клиент с шагом плана (plans.controller.ts): окно «как прошёл шаг» и «Убрать план».
// Сервер ставит день на завтра, у стаба — вчера: просроченный план иначе не получить.
import type { StubApiHandle } from './stubApi';
import { useKeys, type DataPart } from './clientDataPart';
import { dayBack } from './stubRating';

// PracticePlan (prisma) как отдаёт readPlan: userId — числом.
const PLAN = {
  id: 1,
  userId: 1,
  needId: 'attachment',
  practiceText: 'Написать подруге',
  scheduledDate: dayBack(1),
  reminderUtcHour: null,
  done: null,
  checkedAt: null,
  createdAt: `${dayBack(1)}T09:00:00.000Z`,
};
const fixtures = {
  'GET /api/plan/pending': [PLAN],
  'GET /api/plans/history': [PLAN],
};
const made = [
  {
    path: '/api/plan',
    body: { needId: PLAN.needId, practiceText: PLAN.practiceText },
  },
];
const planVolatile = {
  '*.id': 'id строки: его выдаёт база',
  '*.userId': 'id пользователя кейса: у каждой ручки свой',
  '*.scheduledDate': 'сервер ставит завтра, стаб — вчера (просрочен)',
  '*.createdAt': 'время записи',
};

export const PLANS: DataPart = {
  fixtures,
  seed: { 'GET /api/plan/pending': made, 'GET /api/plans/history': made },
  volatile: {
    'GET /api/plan/pending': planVolatile,
    'GET /api/plans/history': planVolatile,
  },
};
export const withPlans = (api: StubApiHandle) =>
  useKeys(api, PLANS, Object.keys(fixtures));
