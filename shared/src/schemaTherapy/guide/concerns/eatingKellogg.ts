import { EATING_SECTIONS as base } from './eatingSections';

export { EATING_MORE } from './eatingMore';

/** РПП: ссылка на «Болезнь на стуле» для работы с образом тела [Келлогг, гл. 9]. Подменяет EATING_SECTIONS для eating_disorders.ts. */
export const EATING_SECTIONS: typeof base = {
  ...base,
  techniques: [...(base.techniques ?? []), 'illness_chairwork'],
};
