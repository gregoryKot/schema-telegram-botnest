export * from './vigilanceYoung';
import { standardsYoungMore as standardsBase } from './vigilanceYoung';

/** Жёсткие стандарты: дополнение по Келлоггу (гл. 6). Подменяет standardsYoungMore для vigilanceStandards.ts. */
export const standardsYoungMore: string[] = [
  ...standardsBase,
  'За Жёсткими стандартами стоит напуганный Критик: он боится, что без давления случится что-то ужасное. С ним можно не только спорить, но и посочувствовать его страху.\nВ диалоге голосов (подход супругов Стоун) цель в том, чтобы клиент сам стал «родителем» и для внутреннего ребёнка, и для этого Критика [Келлогг, гл. 6].',
];
