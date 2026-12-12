export * from './vigilanceYoung';
import { standardsYoungMore as standardsBase } from './vigilanceYoung';

/** Жёсткие стандарты: дополнение по Келлоггу (гл. 6). Подменяет standardsYoungMore для vigilanceStandards.ts. */
export const standardsYoungMore: string[] = [
  ...standardsBase,
  'За Жёсткими стандартами стоит напуганный Критик: он боится, что без давления случится что-то плохое. Ему можно не только возражать, но и сочувствовать. У Стоунов к ребёнку и к Критику ведёт один и тот же путь, путь «родителя» [Келлогг, гл. 6].',
];
