import type { BetweenSessionsItem } from '../types';
import * as stv from './copingStevens';

/** «Между сессиями» копинг-режимов: прежний список и добавка Стивенс–Рёдигер. */
export const detachedProtectorBetweenAll: BetweenSessionsItem[] = stv.plus(
  [
    {
      kind: 'task',
      type: 'mode_intro',
      title: 'Карточка режима',
      note: 'Дать защите имя и заметить, когда она включается',
    },
    {
      kind: 'task',
      type: 'diary_streak',
      title: 'Дневник режимов',
      note: 'Отмечать, когда приходит онемение и что было перед этим',
    },
    {
      kind: 'custom',
      title: 'Две минуты с телом',
      text: 'Раз в день остановиться на две минуты и спросить себя, что чувствуется в теле. Записать одно слово. Если внутри пусто, так и записать.',
    },
  ],
  stv.detachedProtectorBetween,
);

export const detachedSelfSootherBetweenAll: BetweenSessionsItem[] = stv.plus(
  [
    {
      kind: 'task',
      type: 'diary_streak',
      title: 'Дневник режимов',
      note: 'Перед каждым «залипанием» отметить, что чувствуется и чего хочется',
    },
    {
      kind: 'task',
      type: 'mode_intro',
      title: 'Карточка режима',
      note: 'Какую потребность режим закрывает и чем за это приходится платить',
    },
    {
      kind: 'custom',
      title: 'Что под привычкой',
      text: 'Когда тянет к еде, экрану или покупкам, остановиться на минуту. Записать, что чувствуется и какая потребность сейчас не закрыта. Выбрать один прямой способ её закрыть: позвонить, выйти на улицу, лечь спать.',
    },
  ],
  stv.detachedSelfSootherBetween,
);

export const overcontrollerBetweenAll: BetweenSessionsItem[] = stv.plus(
  [
    { kind: 'task', type: 'mode_intro', title: 'Карточка режима' },
    { kind: 'task', type: 'diary_streak', title: 'Дневник режимов' },
    {
      kind: 'custom',
      title: 'Немного неопределённости',
      text: 'Выбрать одно небольшое дело на неделе и оставить его без плана или проверки. Записать, что поднималось внутри и чем всё закончилось.',
    },
  ],
  stv.overcontrollerBetween,
);
