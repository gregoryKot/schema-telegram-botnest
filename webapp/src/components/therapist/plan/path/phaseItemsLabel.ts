import { pluralRu } from '../../../../../../shared/src/utils/pluralRu';

/** «4 пункта» у свёрнутой фазы. */
export const phaseItemsLabel = (n: number): string => `${n} ${pluralRu(n, 'пункт', 'пункта', 'пунктов')}`;
