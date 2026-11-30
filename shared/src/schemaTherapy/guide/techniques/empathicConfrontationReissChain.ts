import { empathicConfrontationMore as groupMore } from './empathicConfrontationGroupReiss';
import { empathicConfrontationAggrandiserMore } from './empathicConfrontationReissAggrandiser';
import { empathicConfrontationManipulativeMore } from './empathicConfrontationReissManipulative';

/** Хвост «Подробнее» к empathic_confrontation по Райс и Фогель: группа (гл. 9), Самовозвеличиватель (гл. 7), Манипулятор (гл. 8). */
export const empathicConfrontationMore: string[] = [
  ...groupMore,
  ...empathicConfrontationAggrandiserMore,
  ...empathicConfrontationManipulativeMore,
];
