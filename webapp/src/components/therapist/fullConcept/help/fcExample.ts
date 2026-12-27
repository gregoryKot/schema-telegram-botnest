// Весь вымышленный случай по ключам вопросов. Импортируется только показом
// (FcHelpPanel, FcExampleView): в записи о клиенте пример не попадает.
import { EXAMPLE_MODES } from './exampleModes';
import { EXAMPLE_PERSON } from './examplePerson';
import { EXAMPLE_ROOTS } from './exampleRoots';
import { EXAMPLE_WORK } from './exampleWork';
import type { FcExample, FcHelpKey } from './fcHelpTypes';

/** Порядок ключей — порядок показа примера целиком. */
export const FC_EXAMPLE: Record<FcHelpKey, FcExample> = { ...EXAMPLE_PERSON, ...EXAMPLE_ROOTS, ...EXAMPLE_MODES, ...EXAMPLE_WORK };

export const EXAMPLE_LABEL = 'Вымышленный случай';
export const EXAMPLE_INTRO = 'Вера, 34 года: имя и все события придуманы. Бессонница после повышения, а дальше видно, как она связана с детством, схемами и ссорами в паре.';
