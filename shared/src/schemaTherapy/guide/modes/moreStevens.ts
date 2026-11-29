import { detachedRoediger as rd } from './detachedProtectorRoediger';
import * as cambB from './detachedProtectorCambridgeB';
import { angryChildMoreBpd, vulnerableChildMore } from './couplesModes';
import * as camb from './angryChildCambridgeB';
import * as cc from './modesCambridgeC';
import * as healthyB from './healthyCambridgeB';
import * as hm from './healthyMore';
import * as stv from './copingStevens';
export { happyChildVoice } from './healthyCambridgeB';
export { happyChildBetween } from './healthyMore';
export { angryChildMoreTechniques } from './couplesModes';
import type { BetweenSessionsItem } from '../types';
import * as stvc from './childStevens';
import { impulsiveChildYoungMore } from './childAngryYoung';

/** «Подробнее» режимов: прежний список и добавки Стивенс–Рёдигер в конце. */
export const detachedProtectorMoreAll: string[] = [
  ...stv.detachedProtectorStevens,
  ...rd.more,
  ...cambB.detachedProtectorCambridgeBMore,
];

export const angryChildMoreAll: string[] = [
  ...angryChildMoreBpd,
  ...camb.angryChildCambridgeMore,
  ...stvc.angryChildStevens,
];

export const vulnerableChildMoreAll: string[] = [
  ...vulnerableChildMore,
  ...cc.vulnerableChildCambridgeCMore,
  ...stv.vulnerableChildStevens,
  ...stv.vulnerableTriggersStevens,
];

export const happyChildMoreAll: string[] = [
  ...hm.happyChildMore,
  ...healthyB.happyChildCambridgeBMore,
  ...stvc.happyChildStevens,
];

export const impulsiveChildMoreAll: string[] = [
  ...impulsiveChildYoungMore,
  ...stvc.impulsiveChildStevens,
];

export const impulsiveChildBetweenAll: BetweenSessionsItem[] = [
  ...stvc.impulsiveChildBetween,
  {
    kind: 'custom',
    title: 'Запланированная свобода',
    text: 'Вписать в неделю одно-два дела ради удовольствия и свободы — открыто, со временем и бюджетом. Когда тянет схватить что-то прямо сейчас, вспомнить, когда будет запланированное. Записать, удалось ли подождать и что помогло.',
  },
  {
    kind: 'task',
    type: 'flashcard',
    title: 'Мне плохо',
    note: 'Пауза перед импульсом: что чувствую, какой режим, что сделаю',
  },
];

export const stubbornChildBetweenAll: BetweenSessionsItem[] = [
  ...stvc.stubbornChildBetween,
  {
    kind: 'custom',
    title: 'Одно открытое «нет»',
    text: 'Каждый день высказать одно предпочтение или отказ в мелочи: фильм, кафе, время встречи. Сказать прямо, без «как хочешь». Вечером записать, что было трудно и чем всё закончилось.',
  },
  {
    kind: 'task',
    type: 'mode_intro',
    title: 'Карточка режима',
    note: 'Когда включается упрямство и против чего оно протестует',
  },
];
