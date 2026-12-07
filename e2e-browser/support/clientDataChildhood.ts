// Клиент с заполненным колесом детства (tracker.controller.ts): итог и удаление результатов.
import type { StubApiHandle } from './stubApi';
import { useKeys, type DataPart } from './clientDataPart';

const RATINGS = {
  attachment: 4,
  autonomy: 6,
  expression: 3,
  play: 5,
  limits: 7,
};

export const CHILDHOOD: DataPart = {
  fixtures: { 'GET /api/childhood-ratings': RATINGS },
  seed: {
    'GET /api/childhood-ratings': [
      { path: '/api/childhood-ratings', body: RATINGS },
    ],
  },
  volatile: {},
};
export const withChildhood = (api: StubApiHandle) =>
  useKeys(api, CHILDHOOD, ['GET /api/childhood-ratings']);
