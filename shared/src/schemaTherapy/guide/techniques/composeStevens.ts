import type { Tr } from '../types';
import { buildChairworkMoreChild } from './chairworkMoreChild';
import { chairworkStevens } from './modeWorkStevens';
import { chairworkKelloggRoles } from './chairworkKelloggRoles';
import { planFarrell, planFarrellShaw } from './farrellPlansMore';
import * as ang from './angerStevens';
import { chairworkAssertivenessKellogg } from './chairworkKelloggCultural';
import { angerMore } from './angerExpressionRoedigerHard';
import * as camb from './angerExpressionCambridge';
import * as extra from './reparentingPatterns';
import { playHandbookSteps, playHandbookMore } from './playHandbook';
import { playAndJoyCouplesMore } from './couplesTechniques';
import { creativeModeWorkAllMore as creativeBase } from './creativeModeWorkChild';

export { exposureChildModeStevens } from './angerStevens';

/** Списки техник: прежний состав и добавки Стивенс–Рёдигер в конце. */
export const buildChairworkMoreAll = (tr: Tr): string[] => [
  ...buildChairworkMoreChild(tr),
  ...chairworkStevens,
  ...ang.chairworkAngerStevens,
  ...chairworkKelloggRoles,
  ...chairworkAssertivenessKellogg,
];

export const playAndJoyStepsAll: string[] = [
  ...extra.playAndJoySteps,
  ...playHandbookSteps,
  ...ang.playStepsStevens,
];

export const playAndJoyMoreAll: string[] = [
  ...extra.playAndJoyMore,
  ...playAndJoyCouplesMore,
  ...playHandbookMore,
  ...ang.playMoreStevens,
];

export const angerExpressionMoreAll: string[] = [
  ...angerMore,
  ...camb.angerExpressionCambridgeMore,
  ...ang.angerExpressionStevens,
];

export const creativeModeWorkAllMore: string[] = [
  ...creativeBase,
  ...ang.creativeModeWorkStevens,
];

export const exposureVoice = (tr: Tr): string[] => [
  tr(
    'Чего именно ты ждёшь, когда войдёшь туда? Запишем — и после сверим.',
    'Чего именно вы ждёте, когда войдёте туда? Запишем — и после сверим.',
  ),
];

export const planMoreAll: string[] = [
  ...planFarrell,
  ...planFarrellShaw,
  ...ang.modePlanStevens,
];
