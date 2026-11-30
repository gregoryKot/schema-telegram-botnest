export * from './vigilanceYoung';
import { standardsYoungMore as standardsBase } from './vigilanceYoung';

/** Жёсткие стандарты: дополнение по Келлоггу (гл. 6). Подменяет standardsYoungMore для vigilanceStandards.ts. */
export const standardsYoungMore: string[] = [
  ...standardsBase,
  'За жёсткими стандартами стоит напуганный Критик: он боится, что без давления случится что-то плохое. Ему можно сочувствовать, а не только спорить с ним; у Стоунов это путь «родителя» для ребёнка и для Критика [Келлогг, гл. 6].',
];
