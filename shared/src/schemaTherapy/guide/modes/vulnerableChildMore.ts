import { vulnerableChildFarrell } from './vulnerableChildFarrell';
import * as vca from './vulnerableChildArntz';
import {
  splitVulnerableChild1,
  splitVulnerableChild3,
} from './moreSplitVulnerableChild';
/** «Подробнее» к режиму vulnerable_child: вынесено, чтобы child.ts не рос. */
export const vulnerableChildMore: string[] = [
  ...vca.vulnerableChildAbuse,
  ...vca.vulnerableChildBasic,
  ...splitVulnerableChild1,
  ...vca.vulnerableChildThoughts,
  'На пустой стул иногда кладут детскую фотографию клиента [Кембридж, бокс 10.1]. Можно и наоборот: терапевт садится на стул ребёнка и просит клиента ответить ему из Хорошего Родителя: клиент видит ребёнка со стороны, жалеет его и переносит это чувство на своего [Хис, гл. 9].',
  'Клиента, который в детстве сам заботился о родителях, рано ставить в роль Здорового Взрослого нельзя: сначала ему нужно побыть ребёнком. При ПРЛ эту роль в рескриптинге берут обычно только в конце терапии [Арнтц ПРЛ, гл. 9].',
  ...splitVulnerableChild3,
  ...vulnerableChildFarrell,
];
