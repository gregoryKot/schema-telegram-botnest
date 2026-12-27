// Объяснения всех вопросов, по ключу FcQuestion.help.
import { HELP_MODES } from './helpModes';
import { HELP_PERSON } from './helpPerson';
import { HELP_ROOTS } from './helpRoots';
import { HELP_WORK } from './helpWork';
import type { FcHelp, FcHelpKey } from './fcHelpTypes';

export const FC_HELP: Record<FcHelpKey, FcHelp> = { ...HELP_PERSON, ...HELP_ROOTS, ...HELP_MODES, ...HELP_WORK };
