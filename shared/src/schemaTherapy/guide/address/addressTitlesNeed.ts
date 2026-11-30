import type { NeedGuide } from '../needTypes';
import type { Titles } from './addressTitles';
import { RELATED_GROUP_TITLE } from './addressSlots';

/** Заголовки разделов листа потребности — как на листе (NeedGuideSheet). */
export const NEED_TITLES: Titles<NeedGuide, 'domainNote'> = {
  essence: 'Суть',
  frustration: 'Фрустрация в детстве',
  schemas: RELATED_GROUP_TITLE.schema,
  care: 'Ограниченное родительство',
  domainNote: 'Общее для домена',
};
