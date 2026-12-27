// Заполненная «Полная концептуализация» офлайн-клиента: «Весь случай» и его печатный вид на стабе.
import type { FullConceptDoc } from '../../shared/src/therapy/fullConcept/types';
import type { StubApiHandle } from './stubApi';
import { OFFLINE_CLIENT } from './therapistCabinet';

const doc: FullConceptDoc = {
  person: {
    age: '34',
    family: 'замужем, двое детей',
    work: 'бухгалтерия',
    reasonFirst: 'ссоры с начальником и бессонница',
    reasonNow: 'страх сказать «нет» дома и на работе',
  },
  roots: { childhood: 'Отец часто отсутствовал, мать критиковала за ошибки.' },
  schemas: {
    main: [
      { schemaId: 'abandonment', experience: 'ждёт, что близкие уйдут' },
      { schemaId: 'defectiveness', experience: 'прячет промахи' },
    ],
  },
  goals: {
    items: [
      { id: 'g', title: 'говорить о своём', schemaIds: ['defectiveness'] },
    ],
    comment: 'не спешить',
  },
};

export const withFullConcept = (api: StubApiHandle): void => {
  api.overrides.set(`GET /api/therapy/full-concept/${OFFLINE_CLIENT.urlCode}`, {
    data: doc,
    version: '2026-11-01T09:00:00.000Z',
    unreadable: false,
  });
};
